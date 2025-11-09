using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models.Planning;

namespace MontajUI.Backend.Controllers
{
    [ApiController]
    [Route("api/planning")]
    [Authorize]
    public class PlanningTasksController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public PlanningTasksController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpPut("tasks/{taskId:int}")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<PlanningTaskDto>> UpdateTask(int taskId, [FromBody] UpdatePlanTaskRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var task = await _context.PlanTasks
                .Include(t => t.Assignments)
                    .ThenInclude(a => a.Personnel)
                .FirstOrDefaultAsync(t => t.Id == taskId);

            if (task == null)
            {
                return NotFound();
            }

            if (request.ParentTaskId.HasValue)
            {
                if (request.ParentTaskId.Value == taskId)
                {
                    return BadRequest(new { message = "Bir gorev kendi parenti olamaz." });
                }

                var parentExists = await _context.PlanTasks.AnyAsync(t =>
                    t.Id == request.ParentTaskId.Value && t.ProjectId == task.ProjectId);

                if (!parentExists)
                {
                    return BadRequest(new { message = "Parent gorev bulunamadi veya ayni projede degil." });
                }
            }

            if (request.ActualStart.HasValue && request.ActualFinish.HasValue &&
                request.ActualFinish < request.ActualStart)
            {
                return BadRequest(new { message = "Gerceklesme bitis tarihi, baslangictan once olamaz." });
            }

            task.ParentTaskId = request.ParentTaskId;
            task.Name = request.Name.Trim();
            task.WbsCode = string.IsNullOrWhiteSpace(request.WbsCode) ? null : request.WbsCode.Trim();
            task.DurationDays = request.DurationDays;
            task.ActualStart = request.ActualStart;
            task.ActualFinish = request.ActualFinish;
            task.PercentComplete = request.PercentComplete;
            task.IsSummary = request.IsSummary;
            task.SortOrder = request.SortOrder;

            await _context.SaveChangesAsync();

            return Ok(task.ToDto());
        }

        [HttpDelete("tasks/{taskId:int}")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<IActionResult> DeleteTask(int taskId)
        {
            var task = await _context.PlanTasks.FindAsync(taskId);
            if (task == null)
            {
                return NotFound();
            }

            var targetIds = await CollectTaskTreeAsync(task.ProjectId, taskId);

            var links = await _context.PlanTaskLinks
                .Where(l => targetIds.Contains(l.PredecessorTaskId) || targetIds.Contains(l.SuccessorTaskId))
                .ToListAsync();

            _context.PlanTaskLinks.RemoveRange(links);

            var tasksToRemove = await _context.PlanTasks
                .Where(t => targetIds.Contains(t.Id))
                .ToListAsync();

            _context.PlanTasks.RemoveRange(tasksToRemove);

            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpGet("tasks/{taskId:int}/assignments")]
        public async Task<ActionResult<IEnumerable<PlanningTaskAssignmentDto>>> GetAssignments(int taskId)
        {
            var task = await _context.PlanTasks
                .Include(t => t.Assignments)
                    .ThenInclude(a => a.Personnel)
                .FirstOrDefaultAsync(t => t.Id == taskId);

            if (task == null)
            {
                return NotFound();
            }

            var assignments = task.Assignments
                .OrderBy(a => a.Personnel.FullName)
                .Select(a => a.ToDto())
                .ToList();

            return Ok(assignments);
        }

        [HttpPost("tasks/{taskId:int}/assignments")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<PlanningTaskAssignmentDto>> CreateAssignment(int taskId, [FromBody] CreatePlanTaskAssignmentRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var task = await _context.PlanTasks
                .Include(t => t.Assignments)
                .FirstOrDefaultAsync(t => t.Id == taskId);

            if (task == null)
            {
                return NotFound();
            }

            var personnel = await _context.Personnel.FindAsync(request.PersonnelId);
            if (personnel == null)
            {
                return BadRequest(new { message = "Personel bulunamadi." });
            }

            if (task.Assignments.Any(a => a.PersonnelId == request.PersonnelId))
            {
                return Conflict(new { message = "Bu personel goreve zaten atanmis." });
            }

            var assignment = new PlanTaskAssignment
            {
                TaskId = taskId,
                PersonnelId = request.PersonnelId,
                Role = string.IsNullOrWhiteSpace(request.Role) ? null : request.Role.Trim(),
                WorkHours = request.WorkHours,
            };

            _context.PlanTaskAssignments.Add(assignment);
            await _context.SaveChangesAsync();

            assignment = await _context.PlanTaskAssignments
                .Include(a => a.Personnel)
                .FirstAsync(a => a.Id == assignment.Id);

            return CreatedAtAction(nameof(GetAssignments), new { taskId }, assignment.ToDto());
        }

        [HttpDelete("assignments/{assignmentId:int}")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<IActionResult> DeleteAssignment(int assignmentId)
        {
            var assignment = await _context.PlanTaskAssignments.FindAsync(assignmentId);
            if (assignment == null)
            {
                return NotFound();
            }

            _context.PlanTaskAssignments.Remove(assignment);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private async Task<HashSet<int>> CollectTaskTreeAsync(int projectId, int rootTaskId)
        {
            var tasks = await _context.PlanTasks
                .Where(t => t.ProjectId == projectId)
                .Select(t => new { t.Id, t.ParentTaskId })
                .ToListAsync();

            var lookup = tasks
                .Where(t => t.ParentTaskId.HasValue)
                .GroupBy(t => t.ParentTaskId!.Value)
                .ToDictionary(g => g.Key, g => g.Select(x => x.Id).ToList());

            var result = new HashSet<int>();
            var stack = new Stack<int>();
            stack.Push(rootTaskId);

            while (stack.Count > 0)
            {
                var current = stack.Pop();
                if (!result.Add(current))
                {
                    continue;
                }

                if (lookup.TryGetValue(current, out var children))
                {
                    foreach (var child in children)
                    {
                        stack.Push(child);
                    }
                }
            }

            return result;
        }
    }
}
