using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models.Planning;
using MontajUI.Backend.Services;
using Xunit;

namespace MontajUI.Backend.Tests
{
    public class PlanningSchedulerTests
    {
        [Fact]
        public async Task RecalculateSchedule_ComputesForwardDatesSkippingWeekends()
        {
            using var context = CreateContext(nameof(RecalculateSchedule_ComputesForwardDatesSkippingWeekends));

            var project = new PlanProject
            {
                Code = "TST01",
                Name = "Test",
                StartDate = new DateTime(2025, 1, 3) // Friday
            };

            context.PlanProjects.Add(project);
            await context.SaveChangesAsync();

            var taskA = new PlanTask { ProjectId = project.Id, Name = "Task A", DurationDays = 2, SortOrder = 1 };
            var taskB = new PlanTask { ProjectId = project.Id, Name = "Task B", DurationDays = 3, SortOrder = 2 };
            var taskC = new PlanTask { ProjectId = project.Id, Name = "Task C", DurationDays = 1, SortOrder = 3 };

            context.PlanTasks.AddRange(taskA, taskB, taskC);
            await context.SaveChangesAsync();

            context.PlanTaskLinks.AddRange(
                new PlanTaskLink
                {
                    ProjectId = project.Id,
                    PredecessorTaskId = taskA.Id,
                    SuccessorTaskId = taskB.Id,
                    LinkType = "FS"
                },
                new PlanTaskLink
                {
                    ProjectId = project.Id,
                    PredecessorTaskId = taskB.Id,
                    SuccessorTaskId = taskC.Id,
                    LinkType = "FS"
                });
            await context.SaveChangesAsync();

            var scheduler = new PlanningScheduler(context);

            var plannedTasks = await scheduler.RecalculateScheduleForProjectAsync(project.Id);

            var ordered = plannedTasks.OrderBy(t => t.SortOrder).ToArray();

            Assert.Equal(new DateTime(2025, 1, 3), ordered[0].PlannedStart);
            Assert.Equal(new DateTime(2025, 1, 6), ordered[0].PlannedFinish); // weekend skipped

            Assert.Equal(new DateTime(2025, 1, 7), ordered[1].PlannedStart);
            Assert.Equal(new DateTime(2025, 1, 9), ordered[1].PlannedFinish);

            Assert.Equal(new DateTime(2025, 1, 10), ordered[2].PlannedStart);
            Assert.Equal(new DateTime(2025, 1, 10), ordered[2].PlannedFinish);
        }

        [Fact]
        public async Task RecalculateSchedule_FlagsCriticalPathTasks()
        {
            using var context = CreateContext(nameof(RecalculateSchedule_FlagsCriticalPathTasks));

            var project = new PlanProject
            {
                Code = "CRIT01",
                Name = "Critical path test",
                StartDate = new DateTime(2025, 2, 3),
            };

            context.PlanProjects.Add(project);
            await context.SaveChangesAsync();

            var taskA = new PlanTask { ProjectId = project.Id, Name = "A", DurationDays = 2, SortOrder = 1 };
            var taskB = new PlanTask { ProjectId = project.Id, Name = "B", DurationDays = 2, SortOrder = 2 };
            var taskC = new PlanTask { ProjectId = project.Id, Name = "C", DurationDays = 2, SortOrder = 3 };
            var taskShort = new PlanTask { ProjectId = project.Id, Name = "Short", DurationDays = 1, SortOrder = 4 };

            context.PlanTasks.AddRange(taskA, taskB, taskC, taskShort);
            await context.SaveChangesAsync();

            context.PlanTaskLinks.AddRange(
                new PlanTaskLink { ProjectId = project.Id, PredecessorTaskId = taskA.Id, SuccessorTaskId = taskB.Id, LinkType = "FS" },
                new PlanTaskLink { ProjectId = project.Id, PredecessorTaskId = taskB.Id, SuccessorTaskId = taskC.Id, LinkType = "FS" }
            );
            await context.SaveChangesAsync();

            var scheduler = new PlanningScheduler(context);
            var result = await scheduler.RecalculateScheduleForProjectAsync(project.Id);

            var reloaded = result.ToDictionary(t => t.Name);

            Assert.True(reloaded["A"].IsCritical);
            Assert.True(reloaded["B"].IsCritical);
            Assert.True(reloaded["C"].IsCritical);
            Assert.False(reloaded["Short"].IsCritical);
        }

        [Fact]
        public async Task RecalculateSchedule_PropagatesCriticalFlagToSummaries()
        {
            using var context = CreateContext(nameof(RecalculateSchedule_PropagatesCriticalFlagToSummaries));

            var project = new PlanProject
            {
                Code = "CRIT02",
                Name = "Summary path",
                StartDate = new DateTime(2025, 3, 3),
            };

            context.PlanProjects.Add(project);
            await context.SaveChangesAsync();

            var summary = new PlanTask
            {
                ProjectId = project.Id,
                Name = "Summary",
                DurationDays = 1,
                SortOrder = 1,
                IsSummary = true,
            };

            context.PlanTasks.Add(summary);
            await context.SaveChangesAsync();

            var child = new PlanTask
            {
                ProjectId = project.Id,
                ParentTaskId = summary.Id,
                Name = "Child Critical",
                DurationDays = 5,
                SortOrder = 2,
            };

            context.PlanTasks.Add(child);
            await context.SaveChangesAsync();

            var scheduler = new PlanningScheduler(context);
            var result = await scheduler.RecalculateScheduleForProjectAsync(project.Id);

            var summaryResult = result.Single(t => t.Name == "Summary");
            var childResult = result.Single(t => t.Name == "Child Critical");

            Assert.True(childResult.IsCritical);
            Assert.True(summaryResult.IsCritical);
        }

        private static ApplicationDbContext CreateContext(string databaseName)
        {
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName)
                .Options;

            return new ApplicationDbContext(options);
        }
    }
}
