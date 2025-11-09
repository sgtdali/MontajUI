using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;

namespace MontajUI.Backend.Controllers
{
    [ApiController]
    [Route("api/site-logs")]
    [Authorize(Roles = "Admin,User")]
    public class SiteLogsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public SiteLogsController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<SiteLog>>> GetSiteLogs(
            [FromQuery] string? project,
            [FromQuery] string? location,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate)
        {
            var query = _context.SiteLogs.AsNoTracking().AsQueryable();

            if (!string.IsNullOrWhiteSpace(project))
            {
                query = query.Where(log => log.ProjectName == project);
            }

            if (!string.IsNullOrWhiteSpace(location))
            {
                query = query.Where(log => log.Location == location);
            }

            if (startDate.HasValue)
            {
                query = query.Where(log => log.Date >= startDate.Value.Date);
            }

            if (endDate.HasValue)
            {
                query = query.Where(log => log.Date <= endDate.Value.Date);
            }

            var logs = await query
                .OrderByDescending(log => log.Date)
                .ThenByDescending(log => log.SiteLogId)
                .ToListAsync();

            return Ok(logs);
        }

        [HttpPost]
        public async Task<ActionResult<SiteLog>> CreateSiteLog([FromBody] SiteLogRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var siteLog = new SiteLog
            {
                Date = request.Date.Date,
                ProjectName = request.ProjectName,
                Location = request.Location,
                SiteManager = request.SiteManager,
                Summary = request.Summary,
                HasCriticalIssues = request.HasCriticalIssues,
                CreatedAt = DateTime.UtcNow,
            };

            _context.SiteLogs.Add(siteLog);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetSiteLogs), new { id = siteLog.SiteLogId }, siteLog);
        }
    }

    public class SiteLogRequest
    {
        [Required]
        public DateTime Date { get; set; }

        [Required]
        [MaxLength(200)]
        public string ProjectName { get; set; } = string.Empty;

        [MaxLength(160)]
        public string? Location { get; set; }

        [MaxLength(120)]
        public string? SiteManager { get; set; }

        [Required]
        [MaxLength(800)]
        public string Summary { get; set; } = string.Empty;

        public bool HasCriticalIssues { get; set; }
    }
}
