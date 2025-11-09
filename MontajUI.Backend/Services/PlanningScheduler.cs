using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models.Planning;

namespace MontajUI.Backend.Services
{
    public class PlanningScheduler : IPlanningScheduler
    {
        private readonly ApplicationDbContext _context;

        public PlanningScheduler(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<IReadOnlyCollection<PlanTask>> RecalculateScheduleForProjectAsync(int projectId, CancellationToken cancellationToken = default)
        {
            var project = await _context.PlanProjects
                .FirstOrDefaultAsync(p => p.Id == projectId, cancellationToken);

            if (project == null)
            {
                throw new PlanningScheduleException($"Proje bulunamadi: {projectId}");
            }

            var tasks = await _context.PlanTasks
                .Where(t => t.ProjectId == projectId)
                .Include(t => t.Assignments)
                    .ThenInclude(a => a.Personnel)
                .OrderBy(t => t.SortOrder)
                .ThenBy(t => t.Id)
                .ToListAsync(cancellationToken);

            var links = await _context.PlanTaskLinks
                .Where(l => l.ProjectId == projectId)
                .ToListAsync(cancellationToken);

            var orderedTaskIds = TopologicalSort(tasks, links);
            var tasksById = tasks.ToDictionary(t => t.Id);
            var predecessors = links
                .GroupBy(l => l.SuccessorTaskId)
                .ToDictionary(g => g.Key, g => g.Select(l => l.PredecessorTaskId).ToArray());

            var projectStart = EnsureWorkday(project.StartDate);

            foreach (var taskId in orderedTaskIds)
            {
                var task = tasksById[taskId];
                var earliest = projectStart;

                if (predecessors.TryGetValue(taskId, out var predecessorIds))
                {
                    foreach (var predecessorId in predecessorIds)
                    {
                        if (!tasksById.TryGetValue(predecessorId, out var predecessorTask) ||
                            predecessorTask.PlannedFinish is null)
                        {
                            continue;
                        }

                        var candidate = NextWorkdayAfter(predecessorTask.PlannedFinish.Value);
                        if (candidate > earliest)
                        {
                            earliest = candidate;
                        }
                    }
                }

                if (task.ParentTaskId.HasValue &&
                    tasksById.TryGetValue(task.ParentTaskId.Value, out var parentTask) &&
                    parentTask.PlannedStart.HasValue &&
                    parentTask.PlannedStart.Value > earliest)
                {
                    earliest = parentTask.PlannedStart.Value;
                }

                earliest = EnsureWorkday(earliest);

                task.PlannedStart = earliest;
                task.PlannedFinish = AddWorkingDaysInclusive(earliest, task.DurationDays);
            }

            AdjustSummaryTasks(tasks);

            await _context.SaveChangesAsync(cancellationToken);

            return tasks
                .OrderBy(t => t.SortOrder)
                .ThenBy(t => t.Id)
                .ToList();
        }

        private static IReadOnlyCollection<int> TopologicalSort(IReadOnlyCollection<PlanTask> tasks, IReadOnlyCollection<PlanTaskLink> links)
        {
            var adjacency = tasks.ToDictionary(t => t.Id, _ => new HashSet<int>());
            var indegree = tasks.ToDictionary(t => t.Id, _ => 0);

            void AddEdge(int from, int to)
            {
                if (from == to)
                {
                    throw new PlanningScheduleException("Bir gorev kendi bagimliligi olamaz.");
                }

                if (!adjacency.TryGetValue(from, out var targets))
                {
                    throw new PlanningScheduleException("Baglanan gorev bulunamadi.");
                }

                if (targets.Add(to))
                {
                    indegree[to]++;
                }
            }

            foreach (var link in links)
            {
                if (!adjacency.ContainsKey(link.PredecessorTaskId) ||
                    !adjacency.ContainsKey(link.SuccessorTaskId))
                {
                    throw new PlanningScheduleException("Gecersiz baglanti: gorev bulunamadi.");
                }

                AddEdge(link.PredecessorTaskId, link.SuccessorTaskId);
            }

            foreach (var task in tasks)
            {
                if (task.ParentTaskId.HasValue)
                {
                    if (!adjacency.ContainsKey(task.ParentTaskId.Value))
                    {
                        throw new PlanningScheduleException("Parent gorev bulunamadi.");
                    }

                    AddEdge(task.ParentTaskId.Value, task.Id);
                }
            }

            var queue = new Queue<int>(indegree.Where(kvp => kvp.Value == 0).Select(kvp => kvp.Key));
            var ordered = new List<int>(tasks.Count);

            while (queue.Count > 0)
            {
                var current = queue.Dequeue();
                ordered.Add(current);

                foreach (var successor in adjacency[current])
                {
                    indegree[successor]--;
                    if (indegree[successor] == 0)
                    {
                        queue.Enqueue(successor);
                    }
                }
            }

            if (ordered.Count != tasks.Count)
            {
                throw new PlanningScheduleException("Planlama bagimliliklarinda dongu tespit edildi.");
            }

            return ordered;
        }

        private static void AdjustSummaryTasks(IEnumerable<PlanTask> tasks)
        {
            var childrenByParent = tasks
                .Where(t => t.ParentTaskId.HasValue)
                .GroupBy(t => t.ParentTaskId!.Value)
                .ToDictionary(g => g.Key, g => g.ToList());

            foreach (var summary in tasks.Where(t => t.IsSummary))
            {
                if (!childrenByParent.TryGetValue(summary.Id, out var children) || children.Count == 0)
                {
                    continue;
                }

                var startCandidates = children
                    .Where(c => c.PlannedStart.HasValue)
                    .Select(c => c.PlannedStart!.Value)
                    .ToList();

                if (startCandidates.Count > 0)
                {
                    summary.PlannedStart = startCandidates.Min();
                }

                var finishCandidates = children
                    .Where(c => c.PlannedFinish.HasValue)
                    .Select(c => c.PlannedFinish!.Value)
                    .ToList();

                if (finishCandidates.Count > 0)
                {
                    summary.PlannedFinish = finishCandidates.Max();
                }
            }
        }

        private static DateTime EnsureWorkday(DateTime date)
        {
            var current = date.Date;
            while (!IsWorkday(current))
            {
                current = current.AddDays(1);
            }

            return current;
        }

        private static DateTime NextWorkdayAfter(DateTime date) => EnsureWorkday(date.AddDays(1));

        private static bool IsWorkday(DateTime date) =>
            date.DayOfWeek != DayOfWeek.Saturday && date.DayOfWeek != DayOfWeek.Sunday;

        private static DateTime AddWorkingDaysInclusive(DateTime start, int durationDays)
        {
            var workdays = Math.Max(durationDays, 1);
            var finish = start;
            var remaining = workdays - 1;

            while (remaining > 0)
            {
                finish = finish.AddDays(1);
                if (IsWorkday(finish))
                {
                    remaining--;
                }
            }

            return finish;
        }
    }
}
