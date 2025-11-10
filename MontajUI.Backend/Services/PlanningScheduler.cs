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
            MarkCriticalPath(tasks, links);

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

        private static void MarkCriticalPath(IReadOnlyCollection<PlanTask> tasks, IReadOnlyCollection<PlanTaskLink> links)
        {
            foreach (var task in tasks)
            {
                task.IsCritical = false;
            }

            if (tasks.Count == 0)
            {
                return;
            }

            var tasksById = tasks.ToDictionary(t => t.Id);
            var adjacency = tasks.ToDictionary(t => t.Id, _ => new List<int>());
            var predecessors = tasks.ToDictionary(t => t.Id, _ => new List<int>());

            foreach (var link in links)
            {
                if (!adjacency.ContainsKey(link.PredecessorTaskId) || !adjacency.ContainsKey(link.SuccessorTaskId))
                {
                    continue;
                }

                adjacency[link.PredecessorTaskId].Add(link.SuccessorTaskId);
                predecessors[link.SuccessorTaskId].Add(link.PredecessorTaskId);
            }

            var indegree = predecessors.ToDictionary(kvp => kvp.Key, kvp => kvp.Value.Count);
            var queue = new Queue<int>(indegree.Where(kvp => kvp.Value == 0).Select(kvp => kvp.Key));
            if (queue.Count == 0)
            {
                foreach (var task in tasks)
                {
                    queue.Enqueue(task.Id);
                }
            }

            var ordered = new List<int>();
            var visited = new HashSet<int>();
            while (queue.Count > 0)
            {
                var current = queue.Dequeue();
                if (!visited.Add(current))
                {
                    continue;
                }

                ordered.Add(current);
                foreach (var successor in adjacency[current])
                {
                    indegree[successor]--;
                    if (indegree[successor] <= 0)
                    {
                        queue.Enqueue(successor);
                    }
                }
            }

            if (ordered.Count != tasks.Count)
            {
                ordered = tasks.Select(t => t.Id).ToList();
            }

            var durations = tasks.ToDictionary(t => t.Id, t => Math.Max(1, t.DurationDays));
            var earliestStart = tasks.ToDictionary(t => t.Id, _ => 0d);
            var earliestFinish = tasks.ToDictionary(t => t.Id, _ => 0d);

            foreach (var taskId in ordered)
            {
                var duration = durations[taskId];
                earliestFinish[taskId] = earliestStart[taskId] + duration;

                foreach (var successor in adjacency[taskId])
                {
                    if (earliestStart[successor] < earliestFinish[taskId])
                    {
                        earliestStart[successor] = earliestFinish[taskId];
                    }
                }
            }

            var longestPathLength = earliestFinish.Values.DefaultIfEmpty(0d).Max();
            var latestFinish = tasks.ToDictionary(t => t.Id, _ => longestPathLength);
            var latestStart = tasks.ToDictionary(t => t.Id, t => longestPathLength - durations[t.Id]);

            foreach (var taskId in Enumerable.Reverse(ordered))
            {
                var successors = adjacency[taskId];
                if (successors.Count > 0)
                {
                    var minLatestStart = successors.Min(successor => latestStart[successor]);
                    latestFinish[taskId] = Math.Min(latestFinish[taskId], minLatestStart);
                }

                latestStart[taskId] = latestFinish[taskId] - durations[taskId];
            }

            foreach (var task in tasks)
            {
                var slack = latestStart[task.Id] - earliestStart[task.Id];
                task.IsCritical = Math.Abs(slack) < 0.001;
            }

            PropagateCriticalToSummaries(tasksById);
        }

        private static void PropagateCriticalToSummaries(IReadOnlyDictionary<int, PlanTask> tasksById)
        {
            var childrenLookup = tasksById.Values
                .Where(t => t.ParentTaskId.HasValue)
                .GroupBy(t => t.ParentTaskId!.Value)
                .ToDictionary(g => g.Key, g => g.Select(child => child.Id).ToList());

            var memo = new Dictionary<int, bool>();

            bool HasCriticalDescendant(int taskId)
            {
                if (memo.TryGetValue(taskId, out var cached))
                {
                    return cached;
                }

                if (!childrenLookup.TryGetValue(taskId, out var children))
                {
                    memo[taskId] = false;
                    return false;
                }

                foreach (var childId in children)
                {
                    var child = tasksById[childId];
                    if (child.IsCritical || HasCriticalDescendant(childId))
                    {
                        memo[taskId] = true;
                        return true;
                    }
                }

                memo[taskId] = false;
                return false;
            }

            foreach (var task in tasksById.Values.Where(t => t.IsSummary))
            {
                if (!task.IsCritical && HasCriticalDescendant(task.Id))
                {
                    task.IsCritical = true;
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
