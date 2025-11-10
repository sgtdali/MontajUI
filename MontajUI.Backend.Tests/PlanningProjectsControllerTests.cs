using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Controllers;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models.Planning;
using MontajUI.Backend.Services;
using Xunit;

namespace MontajUI.Backend.Tests
{
    public class PlanningProjectsControllerTests
    {
        [Fact]
        public async Task GetTasks_ReturnsOrderedDtos()
        {
            using var context = CreateContext(nameof(GetTasks_ReturnsOrderedDtos));
            var scheduler = new FakeScheduler();
            var controller = new PlanningProjectsController(context, scheduler);

            var project = new PlanProject
            {
                Code = "PLAN-01",
                Name = "Planning Project",
                StartDate = DateTime.UtcNow.Date
            };

            context.PlanProjects.Add(project);
            await context.SaveChangesAsync();

            context.PlanTasks.AddRange(
                new PlanTask { ProjectId = project.Id, Name = "Task B", DurationDays = 2, SortOrder = 2 },
                new PlanTask { ProjectId = project.Id, Name = "Task A", DurationDays = 1, SortOrder = 1 });
            await context.SaveChangesAsync();

            var response = await controller.GetTasks(project.Id);

            var okResult = Assert.IsType<OkObjectResult>(response.Result);
            var payload = Assert.IsAssignableFrom<IEnumerable<PlanningTaskDto>>(okResult.Value);
            Assert.Equal(new[] { "Task A", "Task B" }, payload.Select(t => t.Name));
        }

        [Fact]
        public async Task RecalculateSchedule_ReturnsSchedulerPayload()
        {
            using var context = CreateContext(nameof(RecalculateSchedule_ReturnsSchedulerPayload));
            var project = new PlanProject
            {
                Code = "PLAN-02",
                Name = "Planning Project",
                StartDate = DateTime.UtcNow.Date
            };

            context.PlanProjects.Add(project);
            await context.SaveChangesAsync();

            var fakeScheduler = new FakeScheduler
            {
                ReturnValue = new[]
                {
                    new PlanTask
                    {
                        Id = 99,
                        ProjectId = project.Id,
                        Name = "Scheduled",
                        DurationDays = 1,
                        SortOrder = 1,
                        PlannedStart = project.StartDate,
                        PlannedFinish = project.StartDate,
                        IsCritical = true
                    }
                }
            };

            var controller = new PlanningProjectsController(context, fakeScheduler);

            var response = await controller.RecalculateSchedule(project.Id);

            var okResult = Assert.IsType<OkObjectResult>(response.Result);
            var payload = Assert.IsAssignableFrom<IEnumerable<PlanningTaskDto>>(okResult.Value);

            Assert.Equal(project.Id, fakeScheduler.RequestedProjectId);
            var dto = Assert.Single(payload);
            Assert.Equal("Scheduled", dto.Name);
            Assert.Equal(project.StartDate, dto.PlannedStart);
            Assert.True(dto.IsCritical);
        }

        private static ApplicationDbContext CreateContext(string databaseName)
        {
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName)
                .Options;

            return new ApplicationDbContext(options);
        }

        private sealed class FakeScheduler : IPlanningScheduler
        {
            public int RequestedProjectId { get; private set; }

            public IReadOnlyCollection<PlanTask> ReturnValue { get; set; } = Array.Empty<PlanTask>();

            public Task<IReadOnlyCollection<PlanTask>> RecalculateScheduleForProjectAsync(int projectId, CancellationToken cancellationToken = default)
            {
                RequestedProjectId = projectId;
                return Task.FromResult(ReturnValue);
            }
        }
    }
}
