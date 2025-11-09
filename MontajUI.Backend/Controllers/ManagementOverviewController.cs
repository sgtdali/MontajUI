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
            var issues = await _context.Issues.AsNoTracking().ToListAsync();
            var machineReservations = await _context.MachineReservations.AsNoTracking().ToListAsync();
            var personnelCount = await _context.Personnel.CountAsync();
            var activeStatuses = await _context.DailyStatuses
                .AsNoTracking()
                .Where(status => status.Date == DateTime.UtcNow.Date)
                .CountAsync();
            var siteLogs = await _context.SiteLogs
                .AsNoTracking()
                .OrderByDescending(log => log.Date)
                .Take(10)
                .ToListAsync();

            var metrics = new List<SummaryMetricDto>
            {
                new() { Label = "Active Projects", Value = projects.Count.ToString() },
                new() { Label = "People On Site Today", Value = activeStatuses.ToString() },
                new() { Label = "Headcount", Value = personnelCount.ToString() },
                new() { Label = "Open Issues", Value = issues.Count(issue => issue.Status != Models.IssueStatus.Closed).ToString() },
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

            var machineCountByProject = machineReservations
                .GroupBy(reservation => reservation.ProjectName ?? "Unnamed")
                .ToDictionary(group => group.Key, group => group.Count());

            var openIssuesByProject = issues
                .Where(issue => issue.Status != Models.IssueStatus.Closed)
                .GroupBy(issue => issue.ProjectName ?? "Unnamed")
                .ToDictionary(group => group.Key, group => group.Count());

            var issueBreakdown = issues
                .GroupBy(issue => issue.Status.ToString())
                .Select(group => new IssueBreakdownDto
                {
                    Status = group.Key,
                    Count = group.Count(),
                })
                .ToList();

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
                    OpenIssues = openIssuesByProject.TryGetValue(item.ProjectName, out var openIssues) ? openIssues : 0,
                })
                .ToList();

            var criticalLogs = siteLogs
                .Where(log => log.HasCriticalIssues)
                .Take(5)
                .Select(log => new CriticalLogDto
                {
                    SiteLogId = log.SiteLogId,
                    ProjectName = log.ProjectName,
                    Location = log.Location,
                    Summary = log.Summary,
                    Date = DateOnly.FromDateTime(log.Date),
                })
                .ToList();

            var response = new ManagementOverviewResponse
            {
                Metrics = metrics,
                PeoplePerProject = peoplePerProject,
                IssueBreakdown = issueBreakdown,
                TopProjects = topProjects,
                CriticalLogs = criticalLogs,
            };

            return Ok(response);
        }
    }

    public class ManagementOverviewResponse
    {
        public List<SummaryMetricDto> Metrics { get; set; } = new();
        public List<ProjectPeopleDto> PeoplePerProject { get; set; } = new();
        public List<IssueBreakdownDto> IssueBreakdown { get; set; } = new();
        public List<ProjectKpiDto> TopProjects { get; set; } = new();
        public List<CriticalLogDto> CriticalLogs { get; set; } = new();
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

    public class IssueBreakdownDto
    {
        public string Status { get; set; } = string.Empty;
        public int Count { get; set; }
    }

    public class ProjectKpiDto
    {
        public string ProjectName { get; set; } = string.Empty;
        public int PeopleCount { get; set; }
        public int MachinesCount { get; set; }
        public int OpenIssues { get; set; }
    }

    public class CriticalLogDto
    {
        public int SiteLogId { get; set; }
        public string ProjectName { get; set; } = string.Empty;
        public string? Location { get; set; }
        public string Summary { get; set; } = string.Empty;
        public DateOnly Date { get; set; }
    }
}
