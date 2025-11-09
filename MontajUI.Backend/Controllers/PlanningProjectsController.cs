using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models.Planning;
using MontajUI.Backend.Services;

namespace MontajUI.Backend.Controllers
{
    [ApiController]
    [Route("api/planning/projects")]
    [Authorize]
    public class PlanningProjectsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IPlanningScheduler _scheduler;

        public PlanningProjectsController(ApplicationDbContext context, IPlanningScheduler scheduler)
        {
            _context = context;
            _scheduler = scheduler;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<PlanningProjectDto>>> GetProjects()
        {
            var projects = await _context.PlanProjects
                .OrderByDescending(p => p.IsActive)
                .ThenBy(p => p.Code)
                .ToListAsync();

            return Ok(projects.Select(p => p.ToDto()));
        }

        [HttpPost]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<PlanningProjectDto>> CreateProject([FromBody] CreatePlanProjectRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var normalizedCode = request.Code.Trim().ToUpperInvariant();
            var exists = await _context.PlanProjects.AnyAsync(p => p.Code == normalizedCode);
            if (exists)
            {
                return Conflict(new { message = "Bu proje kodu zaten kullanimda." });
            }

            var project = new PlanProject
            {
                Code = normalizedCode,
                Name = request.Name.Trim(),
                StartDate = request.StartDate.Date,
                IsActive = request.IsActive,
            };

            _context.PlanProjects.Add(project);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetProjects), new { id = project.Id }, project.ToDto());
        }

        [HttpPut("{projectId:int}")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<IActionResult> UpdateProject(int projectId, [FromBody] UpdatePlanProjectRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var project = await _context.PlanProjects.FindAsync(projectId);
            if (project == null)
            {
                return NotFound();
            }

            project.Name = request.Name.Trim();
            project.StartDate = request.StartDate.Date;
            project.IsActive = request.IsActive;

            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpDelete("{projectId:int}")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<IActionResult> DeleteProject(int projectId)
        {
            var project = await _context.PlanProjects.FindAsync(projectId);
            if (project == null)
            {
                return NotFound();
            }

            _context.PlanProjects.Remove(project);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpGet("{projectId:int}/tasks")]
        public async Task<ActionResult<IEnumerable<PlanningTaskDto>>> GetTasks(int projectId)
        {
            var exists = await _context.PlanProjects.AnyAsync(p => p.Id == projectId);
            if (!exists)
            {
                return NotFound();
            }

            var tasks = await _context.PlanTasks
                .Where(t => t.ProjectId == projectId)
                .Include(t => t.Assignments)
                    .ThenInclude(a => a.Personnel)
                .OrderBy(t => t.SortOrder)
                .ThenBy(t => t.Id)
                .ToListAsync();

            return Ok(tasks.Select(t => t.ToDto()));
        }

        [HttpPost("{projectId:int}/tasks")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<PlanningTaskDto>> CreateTask(int projectId, [FromBody] CreatePlanTaskRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var project = await _context.PlanProjects.FindAsync(projectId);
            if (project == null)
            {
                return NotFound();
            }

            if (request.ParentTaskId.HasValue)
            {
                var parentExists = await _context.PlanTasks.AnyAsync(t =>
                    t.Id == request.ParentTaskId.Value && t.ProjectId == projectId);
                if (!parentExists)
                {
                    return BadRequest(new { message = "Parent gorev bulunamadi veya ayni projede degil." });
                }
            }

            var maxSort = await _context.PlanTasks
                .Where(t => t.ProjectId == projectId)
                .Select(t => (int?)t.SortOrder)
                .MaxAsync() ?? 0;

            var sortOrder = request.SortOrder == 0 ? maxSort + 1 : request.SortOrder;

            var task = new PlanTask
            {
                ProjectId = projectId,
                ParentTaskId = request.ParentTaskId,
                Name = request.Name.Trim(),
                WbsCode = string.IsNullOrWhiteSpace(request.WbsCode) ? null : request.WbsCode.Trim(),
                DurationDays = request.DurationDays,
                PercentComplete = 0,
                IsSummary = request.IsSummary,
                SortOrder = sortOrder,
            };

            _context.PlanTasks.Add(task);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetTasks), new { projectId }, task.ToDto());
        }

        [HttpGet("{projectId:int}/links")]
        public async Task<ActionResult<IEnumerable<PlanningTaskLinkDto>>> GetLinks(int projectId)
        {
            var exists = await _context.PlanProjects.AnyAsync(p => p.Id == projectId);
            if (!exists)
            {
                return NotFound();
            }

            var links = await _context.PlanTaskLinks
                .Where(l => l.ProjectId == projectId)
                .ToListAsync();

            return Ok(links.Select(l => l.ToDto()));
        }

        [HttpPost("{projectId:int}/links")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<PlanningTaskLinkDto>> CreateLink(int projectId, [FromBody] CreatePlanTaskLinkRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            if (!string.Equals(request.LinkType, "FS", StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new { message = "Bu surumde yalnizca FS (Finish-to-Start) baglari desteklenmektedir." });
            }

            if (request.PredecessorTaskId == request.SuccessorTaskId)
            {
                return BadRequest(new { message = "Baglanacak gorevler farkli olmalidir." });
            }

            var relatedTasks = await _context.PlanTasks
                .Where(t => t.ProjectId == projectId &&
                            (t.Id == request.PredecessorTaskId || t.Id == request.SuccessorTaskId))
                .Select(t => t.Id)
                .ToListAsync();

            if (relatedTasks.Count != 2)
            {
                return BadRequest(new { message = "Baglanti icin secilen gorevler bulunamadi." });
            }

            var exists = await _context.PlanTaskLinks.AnyAsync(l =>
                l.ProjectId == projectId &&
                l.PredecessorTaskId == request.PredecessorTaskId &&
                l.SuccessorTaskId == request.SuccessorTaskId);

            if (exists)
            {
                return Conflict(new { message = "Bu gorevler arasinda zaten baglanti var." });
            }

            var link = new PlanTaskLink
            {
                ProjectId = projectId,
                PredecessorTaskId = request.PredecessorTaskId,
                SuccessorTaskId = request.SuccessorTaskId,
                LinkType = "FS",
            };

            _context.PlanTaskLinks.Add(link);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetLinks), new { projectId }, link.ToDto());
        }

        [HttpDelete("~/api/planning/links/{linkId:int}")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<IActionResult> DeleteLink(int linkId)
        {
            var link = await _context.PlanTaskLinks.FindAsync(linkId);
            if (link == null)
            {
                return NotFound();
            }

            _context.PlanTaskLinks.Remove(link);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpPost("{projectId:int}/recalculate")]
        [Authorize]
        public async Task<ActionResult<IEnumerable<PlanningTaskDto>>> RecalculateSchedule(int projectId)
        {
            try
            {
                var tasks = await _scheduler.RecalculateScheduleForProjectAsync(projectId);
                return Ok(tasks.Select(t => t.ToDto()));
            }
            catch (PlanningScheduleException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}
