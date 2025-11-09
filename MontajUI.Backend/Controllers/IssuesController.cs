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
    [Route("api/issues")]
    [Authorize(Roles = "Admin,User")]
    public class IssuesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public IssuesController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<Issue>>> GetIssues(
            [FromQuery] string? project,
            [FromQuery] IssueStatus? status,
            [FromQuery] string? responsible)
        {
            var query = _context.Issues.AsNoTracking().AsQueryable();

            if (!string.IsNullOrWhiteSpace(project))
            {
                query = query.Where(issue => issue.ProjectName == project);
            }

            if (status.HasValue)
            {
                query = query.Where(issue => issue.Status == status.Value);
            }

            if (!string.IsNullOrWhiteSpace(responsible))
            {
                query = query.Where(issue => issue.Responsible.Contains(responsible));
            }

            var issues = await query
                .OrderBy(issue => issue.Status)
                .ThenBy(issue => issue.DueDate)
                .ToListAsync();

            return Ok(issues);
        }

        [HttpPost]
        public async Task<ActionResult<Issue>> CreateIssue([FromBody] IssueRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var issue = new Issue
            {
                ProjectName = request.ProjectName,
                Category = request.Category,
                Title = request.Title,
                Description = request.Description,
                Responsible = request.Responsible,
                Status = request.Status,
                DueDate = request.DueDate.Date,
                CreatedAt = DateTime.UtcNow,
            };

            _context.Issues.Add(issue);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetIssues), new { id = issue.IssueId }, issue);
        }
    }

    public class IssueRequest
    {
        [Required]
        [MaxLength(200)]
        public string ProjectName { get; set; } = string.Empty;

        [MaxLength(120)]
        public string Category { get; set; } = string.Empty;

        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        [Required]
        [MaxLength(2000)]
        public string Description { get; set; } = string.Empty;

        [MaxLength(120)]
        public string Responsible { get; set; } = string.Empty;

        [Required]
        public IssueStatus Status { get; set; } = IssueStatus.Open;

        public DateTime DueDate { get; set; }
    }
}
