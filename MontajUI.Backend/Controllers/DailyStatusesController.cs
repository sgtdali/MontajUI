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
    [Route("api/personnel/statuses")]
    [Authorize(Roles = "Admin,User")]
    public class DailyStatusesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DailyStatusesController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<DailyStatusResponse>>> GetDailyStatuses(
            [FromQuery] DailyStatusQuery query)
        {
            var statusQuery = _context.DailyStatuses
                .AsNoTracking()
                .Include(s => s.Personnel)
                .AsQueryable();
            if (query.StartDate.HasValue)
            {
                var start = query.StartDate.Value.Date;
                statusQuery = statusQuery.Where(s => s.Date >= start);
            }

            if (query.EndDate.HasValue)
            {
                var end = query.EndDate.Value.Date;
                statusQuery = statusQuery.Where(s => s.Date <= end);
            }

            if (!string.IsNullOrWhiteSpace(query.Department))
            {
                statusQuery = statusQuery.Where(s => s.Personnel.Department == query.Department);
            }

            if (!string.IsNullOrWhiteSpace(query.Project))
            {
                var projectValue = query.Project.Trim();
                statusQuery = statusQuery.Where(s =>
                    s.ProjectCode == projectValue || s.ProjectName == projectValue);
            }

            if (!string.IsNullOrWhiteSpace(query.Location))
            {
                var location = query.Location.Trim();
                statusQuery = statusQuery.Where(s => s.Location == location);
            }

            HashSet<int>? personnelFilter = null;
            if (query.PersonnelIds != null && query.PersonnelIds.Count > 0)
            {
                personnelFilter = query.PersonnelIds
                    .Where(id => id > 0)
                    .ToHashSet();
            }

            HashSet<PersonnelStatusType>? statusTypeFilter = null;
            if (query.StatusTypes != null && query.StatusTypes.Count > 0)
            {
                statusTypeFilter = query.StatusTypes.ToHashSet();
            }

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var search = query.Search.Trim().ToLower();
                statusQuery = statusQuery.Where(s =>
                    s.Personnel.FullName.ToLower().Contains(search) ||
                    (s.Personnel.Department != null && s.Personnel.Department.ToLower().Contains(search)) ||
                    (s.ProjectName != null && s.ProjectName.ToLower().Contains(search)) ||
                    (s.ProjectCode != null && s.ProjectCode.ToLower().Contains(search)));
            }

            var results = await statusQuery
                .OrderBy(s => s.Date)
                .ThenBy(s => s.Personnel.FullName)
                .Select(s => new DailyStatusResponse
                {
                    DailyStatusId = s.DailyStatusId,
                    Date = DateOnly.FromDateTime(s.Date),
                    PersonnelId = s.PersonnelId,
                    PersonnelName = s.Personnel.FullName,
                    Department = s.Personnel.Department,
                    StatusType = s.StatusType,
                    ProjectCode = s.ProjectCode,
                    ProjectName = s.ProjectName,
                    Location = s.Location,
                    Note = s.Note,
                    CreatedAt = s.CreatedAt,
                    CreatedBy = s.CreatedBy,
                    UpdatedAt = s.UpdatedAt,
                    UpdatedBy = s.UpdatedBy
                })
                .ToListAsync();

            if (personnelFilter != null && personnelFilter.Count > 0)
            {
                results = results
                    .Where(result => personnelFilter.Contains(result.PersonnelId))
                    .ToList();
            }

            if (statusTypeFilter != null && statusTypeFilter.Count > 0)
            {
                results = results
                    .Where(result => statusTypeFilter.Contains(result.StatusType))
                    .ToList();
            }

            return Ok(results);
        }

        [HttpPost("bulk")]
        public async Task<ActionResult<IEnumerable<DailyStatusResponse>>> BulkUpsertStatuses(
            [FromBody] DailyStatusBulkRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            if (request.StartDate.Date > request.EndDate.Date)
            {
                return BadRequest("Start date must be before end date.");
            }

            if (request.PersonnelIds == null || request.PersonnelIds.Count == 0)
            {
                return BadRequest("At least one personnel must be selected.");
            }

            var uniquePersonnelIds = request.PersonnelIds.Distinct().ToList();
            var personnelIdSet = uniquePersonnelIds.ToHashSet();
            var minPersonnelId = uniquePersonnelIds.Min();
            var maxPersonnelId = uniquePersonnelIds.Max();

            var existingPersonnel = await _context.Personnel
                .Where(p => p.PersonnelId >= minPersonnelId && p.PersonnelId <= maxPersonnelId)
                .Select(p => p.PersonnelId)
                .ToListAsync();

            existingPersonnel = existingPersonnel
                .Where(id => personnelIdSet.Contains(id))
                .ToList();

            if (existingPersonnel.Count != uniquePersonnelIds.Count)
            {
                var missing = uniquePersonnelIds.Except(existingPersonnel).ToList();
                return BadRequest($"Unknown personnel identifiers: {string.Join(", ", missing)}");
            }

            var startDate = request.StartDate.Date;
            var endDate = request.EndDate.Date;

            var existingStatuses = await _context.DailyStatuses
                .Where(s =>
                    s.Date >= startDate &&
                    s.Date <= endDate &&
                    s.PersonnelId >= minPersonnelId &&
                    s.PersonnelId <= maxPersonnelId)
                .ToListAsync();

            existingStatuses = existingStatuses
                .Where(s => personnelIdSet.Contains(s.PersonnelId))
                .ToList();

            var lookup = existingStatuses.ToDictionary(
                s => (s.PersonnelId, DateOnly.FromDateTime(s.Date)));

            var saveTime = DateTime.UtcNow;

            for (var date = startDate; date <= endDate; date = date.AddDays(1))
            {
                var dateOnly = DateOnly.FromDateTime(date);

                foreach (var personnelId in uniquePersonnelIds)
                {
                    if (lookup.TryGetValue((personnelId, dateOnly), out var existing))
                    {
                        existing.StatusType = request.StatusType;
                        existing.ProjectCode = request.ProjectCode?.Trim();
                        existing.ProjectName = request.ProjectName?.Trim();
                        existing.Location = request.Location?.Trim();
                        existing.Note = request.Note?.Trim();
                        existing.UpdatedAt = saveTime;
                        existing.UpdatedBy = request.Actor?.Trim();
                        continue;
                    }

                    var newStatus = new DailyStatus
                    {
                        PersonnelId = personnelId,
                        Date = DateTime.SpecifyKind(date, DateTimeKind.Unspecified),
                        StatusType = request.StatusType,
                        ProjectCode = request.ProjectCode?.Trim(),
                        ProjectName = request.ProjectName?.Trim(),
                        Location = request.Location?.Trim(),
                        Note = request.Note?.Trim(),
                        CreatedAt = saveTime,
                        CreatedBy = request.Actor?.Trim()
                    };

                    _context.DailyStatuses.Add(newStatus);
                    lookup[(personnelId, dateOnly)] = newStatus;
                }
            }

            await _context.SaveChangesAsync();

            var persistedQuery = _context.DailyStatuses
                .AsNoTracking()
                .Include(s => s.Personnel)
                .Where(s =>
                    s.Date >= startDate &&
                    s.Date <= endDate &&
                    s.PersonnelId >= minPersonnelId &&
                    s.PersonnelId <= maxPersonnelId);

            var persisted = await persistedQuery.ToListAsync();

            var filteredPersisted = persisted
                .Where(s => personnelIdSet.Contains(s.PersonnelId))
                .Select(ToResponseWithPersonnel);

            return Ok(filteredPersisted);
        }

        [HttpPost]
        public async Task<ActionResult<DailyStatusResponse>> CreateStatus([FromBody] DailyStatusRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var personnelExists = await _context.Personnel
                .AnyAsync(p => p.PersonnelId == request.PersonnelId);

            if (!personnelExists)
            {
                return BadRequest("Personnel record not found.");
            }

            var date = request.Date.Date;
            var collision = await _context.DailyStatuses.AnyAsync(s =>
                s.PersonnelId == request.PersonnelId &&
                s.Date == date);

            if (collision)
            {
                return Conflict("Status already exists for the selected day.");
            }

            var status = new DailyStatus
            {
                PersonnelId = request.PersonnelId,
                Date = DateTime.SpecifyKind(date, DateTimeKind.Unspecified),
                StatusType = request.StatusType,
                ProjectCode = request.ProjectCode?.Trim(),
                ProjectName = request.ProjectName?.Trim(),
                Location = request.Location?.Trim(),
                Note = request.Note?.Trim(),
                CreatedAt = DateTime.UtcNow,
                CreatedBy = request.Actor?.Trim()
            };

            _context.DailyStatuses.Add(status);
            await _context.SaveChangesAsync();

            var persisted = await _context.DailyStatuses
                .AsNoTracking()
                .Include(s => s.Personnel)
                .FirstAsync(s => s.DailyStatusId == status.DailyStatusId);

            return CreatedAtAction(nameof(GetDailyStatuses), new { id = status.DailyStatusId }, ToResponseWithPersonnel(persisted));
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> UpdateStatus(int id, [FromBody] DailyStatusRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var status = await _context.DailyStatuses
                .Include(s => s.Personnel)
                .FirstOrDefaultAsync(s => s.DailyStatusId == id);

            if (status == null)
            {
                return NotFound();
            }

            if (status.PersonnelId != request.PersonnelId)
            {
                var personnelExists = await _context.Personnel
                    .AnyAsync(p => p.PersonnelId == request.PersonnelId);

                if (!personnelExists)
                {
                    return BadRequest("Personnel record not found.");
                }
            }

            var newDate = request.Date.Date;

            var conflict = await _context.DailyStatuses.AnyAsync(s =>
                s.DailyStatusId != id &&
                s.PersonnelId == request.PersonnelId &&
                s.Date == newDate);

            if (conflict)
            {
                return Conflict("Another status exists for the selected personnel and date.");
            }

            status.PersonnelId = request.PersonnelId;
            status.Date = DateTime.SpecifyKind(newDate, DateTimeKind.Unspecified);
            status.StatusType = request.StatusType;
            status.ProjectCode = request.ProjectCode?.Trim();
            status.ProjectName = request.ProjectName?.Trim();
            status.Location = request.Location?.Trim();
            status.Note = request.Note?.Trim();
            status.UpdatedAt = DateTime.UtcNow;
            status.UpdatedBy = request.Actor?.Trim();

            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteStatus(int id)
        {
            var status = await _context.DailyStatuses.FindAsync(id);
            if (status == null)
            {
                return NotFound();
            }

            _context.DailyStatuses.Remove(status);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private static DailyStatusResponse ToResponse(DailyStatus status) =>
            new DailyStatusResponse
            {
                DailyStatusId = status.DailyStatusId,
                Date = DateOnly.FromDateTime(status.Date),
                PersonnelId = status.PersonnelId,
                StatusType = status.StatusType,
                ProjectCode = status.ProjectCode,
                ProjectName = status.ProjectName,
                Location = status.Location,
                Note = status.Note,
                CreatedAt = status.CreatedAt,
                CreatedBy = status.CreatedBy,
                UpdatedAt = status.UpdatedAt,
                UpdatedBy = status.UpdatedBy
            };

        private static DailyStatusResponse ToResponseWithPersonnel(DailyStatus status)
        {
            var response = ToResponse(status);
            response.PersonnelName = status.Personnel?.FullName;
            response.Department = status.Personnel?.Department;
            return response;
        }
    }

    public class DailyStatusQuery
    {
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public string? Department { get; set; }
        public string? Project { get; set; }
        public string? Location { get; set; }
        public string? Search { get; set; }
        public List<int>? PersonnelIds { get; set; }
        public List<PersonnelStatusType>? StatusTypes { get; set; }
    }

    public class DailyStatusBulkRequest
    {
        [Required]
        public List<int> PersonnelIds { get; set; } = new();

        [Required]
        public DateTime StartDate { get; set; }

        [Required]
        public DateTime EndDate { get; set; }

        [Required]
        public PersonnelStatusType StatusType { get; set; }

        [MaxLength(120)]
        public string? ProjectCode { get; set; }

        [MaxLength(200)]
        public string? ProjectName { get; set; }

        [MaxLength(120)]
        public string? Location { get; set; }

        [MaxLength(1000)]
        public string? Note { get; set; }

        [MaxLength(100)]
        public string? Actor { get; set; }
    }

    public class DailyStatusRequest
    {
        [Required]
        public int PersonnelId { get; set; }

        [Required]
        public DateTime Date { get; set; }

        [Required]
        public PersonnelStatusType StatusType { get; set; }

        [MaxLength(120)]
        public string? ProjectCode { get; set; }

        [MaxLength(200)]
        public string? ProjectName { get; set; }

        [MaxLength(120)]
        public string? Location { get; set; }

        [MaxLength(1000)]
        public string? Note { get; set; }

        [MaxLength(100)]
        public string? Actor { get; set; }
    }

    public class DailyStatusResponse
    {
        public int DailyStatusId { get; set; }
        public DateOnly Date { get; set; }
        public int PersonnelId { get; set; }
        public string? PersonnelName { get; set; }
        public string? Department { get; set; }
        public PersonnelStatusType StatusType { get; set; }
        public string? ProjectCode { get; set; }
        public string? ProjectName { get; set; }
        public string? Location { get; set; }
        public string? Note { get; set; }
        public string? CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public string? UpdatedBy { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}
