using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;

namespace MontajUI.Backend.Controllers
{
    [ApiController]
    [Route("api/reports/management")]
    [Authorize(Roles = "Admin,User")]
    public class ManagementOverviewController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public ManagementOverviewController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<ManagementOverviewResponse>> GetOverview()
        {
            var projects = await _context.Projects.AsNoTracking().ToListAsync();
            var personnelCount = await _context.Personnel.CountAsync();
            var activeStatuses = await _context.DailyStatuses
                .AsNoTracking()
                .Where(status => status.Date == DateTime.UtcNow.Date)
                .CountAsync();

            var metrics = new List<SummaryMetricDto>
            {
                new() { Label = "Active Projects", Value = projects.Count.ToString() },
                new() { Label = "People On Site Today", Value = activeStatuses.ToString() },
                new() { Label = "Headcount", Value = personnelCount.ToString() },
            };

            var peoplePerProject = await _context.DailyStatuses
                .AsNoTracking()
                .Where(status => status.Date >= DateTime.UtcNow.Date.AddDays(-2))
                .GroupBy(status => status.ProjectName ?? status.ProjectCode ?? "Unnamed")
                .Select(group => new ProjectPeopleDto
                {
                    Project = group.Key,
                    People = group.Select(status => status.PersonnelId).Distinct().Count(),
                })
                .OrderByDescending(item => item.People)
                .Take(10)
                .ToListAsync();

            var machineCountByProject = new Dictionary<string, int>();

            var topProjectsRaw = await _context.DailyStatuses
                .AsNoTracking()
                .GroupBy(status => status.ProjectName ?? status.ProjectCode ?? "Unnamed")
                .Select(group => new ProjectKpiDto
                {
                    ProjectName = group.Key,
                    PeopleCount = group.Select(status => status.PersonnelId).Distinct().Count(),
                })
                .OrderByDescending(kpi => kpi.PeopleCount)
                .Take(5)
                .ToListAsync();

            var topProjects = topProjectsRaw
                .Select(item => new ProjectKpiDto
                {
                    ProjectName = item.ProjectName,
                    PeopleCount = item.PeopleCount,
                    MachinesCount = machineCountByProject.TryGetValue(item.ProjectName, out var machineCount) ? machineCount : 0,
                })
                .ToList();

            var response = new ManagementOverviewResponse
            {
                Metrics = metrics,
                PeoplePerProject = peoplePerProject,
                TopProjects = topProjects,
            };

            return Ok(response);
        }
    }

    public class ManagementOverviewResponse
    {
        public List<SummaryMetricDto> Metrics { get; set; } = new();
        public List<ProjectPeopleDto> PeoplePerProject { get; set; } = new();
        public List<ProjectKpiDto> TopProjects { get; set; } = new();
    }

    public class SummaryMetricDto
    {
        public string Label { get; set; } = string.Empty;
        public string Value { get; set; } = string.Empty;
    }

    public class ProjectPeopleDto
    {
        public string Project { get; set; } = string.Empty;
        public int People { get; set; }
    }

    public class ProjectKpiDto
    {
        public string ProjectName { get; set; } = string.Empty;
        public int PeopleCount { get; set; }
        public int MachinesCount { get; set; }
    }

}
