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
using MontajUI.Backend.Services;

namespace MontajUI.Backend.Controllers
{
    [ApiController]
    [Route("api/inventory")]
    [Authorize]
    public class InventoryController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IStockService _stockService;
        private readonly ICalibrationService _calibrationService;

        public InventoryController(
            ApplicationDbContext context,
            IStockService stockService,
            ICalibrationService calibrationService)
        {
            _context = context;
            _stockService = stockService;
            _calibrationService = calibrationService;
        }

        [HttpGet("assignments")]
        public async Task<ActionResult<IEnumerable<InventoryAssignmentDto>>> GetAssignments(
            [FromQuery] int? personnelId,
            [FromQuery] int? itemId,
            [FromQuery] bool activeOnly = true)
        {
            var query = _context.InventoryAssignments
                .AsNoTracking()
                .Include(a => a.EquipmentItem)
                .Include(a => a.Personnel)
                .AsQueryable();

            if (personnelId.HasValue)
            {
                query = query.Where(a => a.PersonnelId == personnelId);
            }

            if (itemId.HasValue)
            {
                query = query.Where(a => a.EquipmentItemId == itemId);
            }

            if (activeOnly)
            {
                query = query.Where(a => a.Status == "Active" && a.QuantityRemaining > 0);
            }

            var rows = await query
                .OrderByDescending(a => a.AssignedAt)
                .ToListAsync();

            return Ok(rows.Select(MapAssignment));
        }

        [HttpGet("movements")]
        public async Task<ActionResult<IEnumerable<InventoryMovementDto>>> GetMovements(
            [FromQuery] int? itemId,
            [FromQuery] int? personnelId,
            [FromQuery] int take = 200)
        {
            var query = _context.InventoryMovements
                .AsNoTracking()
                .Include(m => m.EquipmentItem)
                .Include(m => m.Personnel)
                .OrderByDescending(m => m.CreatedAt)
                .AsQueryable();

            if (itemId.HasValue)
            {
                query = query.Where(m => m.EquipmentItemId == itemId);
            }

            if (personnelId.HasValue)
            {
                query = query.Where(m => m.PersonnelId == personnelId);
            }

            take = Math.Clamp(take, 20, 500);

            var rows = await query.Take(take).ToListAsync();
            return Ok(rows.Select(MapMovement));
        }

        [HttpGet("locations")]
        public async Task<ActionResult<IEnumerable<LocationListItemDto>>> GetLocations()
        {
            var locations = await _context.Locations
                .AsNoTracking()
                .Where(l => l.IsActive)
                .OrderBy(l => l.Name)
                .Select(l => new LocationListItemDto
                {
                    LocationId = l.LocationId,
                    Name = l.Name,
                    Code = l.Code,
                })
                .ToListAsync();

            return Ok(locations);
        }

        [HttpGet("scrap-loss")]
        public async Task<ActionResult<IEnumerable<ScrapLossReportRowDto>>> GetScrapLossReport(
            [FromQuery] ScrapLossReportFilterDto filters)
        {
            var query = _context.InventoryMovements
                .AsNoTracking()
                .Include(m => m.EquipmentItem)
                .Include(m => m.Personnel)
                .Where(m => m.MovementType == "SCRAP" || m.MovementType == "LOST")
                .AsQueryable();

            if (filters.StartDate.HasValue)
            {
                var start = filters.StartDate.Value.Date;
                query = query.Where(m => m.CreatedAt >= start);
            }

            if (filters.EndDate.HasValue)
            {
                var endExclusive = filters.EndDate.Value.Date.AddDays(1);
                query = query.Where(m => m.CreatedAt < endExclusive);
            }

            if (!string.IsNullOrWhiteSpace(filters.MovementType) &&
                (string.Equals(filters.MovementType, "SCRAP", StringComparison.OrdinalIgnoreCase) ||
                 string.Equals(filters.MovementType, "LOST", StringComparison.OrdinalIgnoreCase)))
            {
                var normalizedType = filters.MovementType!.ToUpperInvariant();
                query = query.Where(m => m.MovementType == normalizedType);
            }

            if (filters.ItemId.HasValue)
            {
                query = query.Where(m => m.EquipmentItemId == filters.ItemId.Value);
            }

            if (filters.PersonnelId.HasValue)
            {
                query = query.Where(m => m.PersonnelId == filters.PersonnelId.Value);
            }

            var rows = await query
                .OrderByDescending(m => m.CreatedAt)
                .Select(m => new ScrapLossReportRowDto
                {
                    MovementId = m.InventoryMovementId,
                    CreatedAt = m.CreatedAt,
                    MovementType = m.MovementType,
                    ItemId = m.EquipmentItemId,
                    ItemName = m.EquipmentItem!.KalemTanim,
                    ItemCode = m.EquipmentItem.KalemNo,
                    Quantity = m.Quantity,
                    PersonnelId = m.PersonnelId,
                    PersonnelName = m.Personnel != null ? m.Personnel.FullName : null,
                    Reason = m.Reason,
                })
                .ToListAsync();

            return Ok(rows);
        }

        [HttpGet("reports/stock-overview")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<StockOverviewResultDto>> GetStockOverview(
            [FromServices] IStockOverviewService stockOverviewService,
            [FromQuery] int? locationId,
            [FromQuery] string? search)
        {
            var overview = await stockOverviewService.GetStockOverviewAsync(locationId);
            var filtered = overview.Items.AsEnumerable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var normalized = search.Trim().ToLower();
                filtered = filtered.Where(item =>
                    item.ItemName.ToLower().Contains(normalized) ||
                    (!string.IsNullOrEmpty(item.ItemCode) && item.ItemCode.ToLower().Contains(normalized)));
            }

            var filteredList = filtered.ToList();
            var summary = new StockOverviewSummaryDto
            {
                TotalItems = filteredList.Count,
                TotalQuantityOnHand = filteredList.Sum(i => i.TotalOnHand),
                TotalQuantityAssigned = filteredList.Sum(i => i.TotalAssigned),
                TotalCriticalItems = filteredList.Count(i => i.IsBelowMinStock),
            };

            return Ok(new StockOverviewResultDto
            {
                Summary = summary,
                Items = filteredList,
            });
        }

        [HttpGet("reports/critical-stock")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<CriticalStockReportDto>> GetCriticalStock(
            [FromServices] IStockOverviewService stockOverviewService,
            [FromQuery] int? locationId,
            [FromQuery] string? search)
        {
            var overview = await stockOverviewService.GetStockOverviewAsync(locationId);
            var filtered = overview.Items
                .Where(item => item.IsBelowMinStock);

            if (!string.IsNullOrWhiteSpace(search))
            {
                var normalized = search.Trim().ToLower();
                filtered = filtered.Where(item =>
                    item.ItemName.ToLower().Contains(normalized) ||
                    (!string.IsNullOrEmpty(item.ItemCode) && item.ItemCode.ToLower().Contains(normalized)));
            }

            var criticalList = filtered.ToList();

            var summary = new StockOverviewSummaryDto
            {
                TotalItems = criticalList.Count,
                TotalQuantityOnHand = criticalList.Sum(i => i.TotalOnHand),
                TotalQuantityAssigned = criticalList.Sum(i => i.TotalAssigned),
                TotalCriticalItems = criticalList.Count,
            };

            return Ok(new CriticalStockReportDto
            {
                Summary = summary,
                Items = criticalList,
            });
        }

        [HttpGet("movements/report")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<InventoryMovementReportDto>> GetInventoryMovementReport(
            [FromQuery] InventoryMovementReportFilterDto filters)
        {
            var query = _context.InventoryMovements
                .AsNoTracking()
                .Include(m => m.EquipmentItem)
                .Include(m => m.Personnel)
                .AsQueryable();

            if (filters.StartDate.HasValue)
            {
                var startDate = filters.StartDate.Value.Date;
                query = query.Where(m => m.CreatedAt >= startDate);
            }

            if (filters.EndDate.HasValue)
            {
                var endDate = filters.EndDate.Value.Date.AddDays(1).AddTicks(-1);
                query = query.Where(m => m.CreatedAt <= endDate);
            }

            if (!string.IsNullOrWhiteSpace(filters.MovementTypes))
            {
                var allowedTypes = filters.MovementTypes.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                    .Select(t => t.ToUpperInvariant())
                    .ToList();

                if (allowedTypes.Count > 0)
                {
                    query = query.Where(m => allowedTypes.Contains(m.MovementType.ToUpper()));
                }
            }

            if (filters.ItemId.HasValue)
            {
                query = query.Where(m => m.EquipmentItemId == filters.ItemId.Value);
            }

            if (filters.PersonnelId.HasValue)
            {
                query = query.Where(m => m.PersonnelId == filters.PersonnelId.Value);
            }

            var rows = await query
                .OrderByDescending(m => m.CreatedAt)
                .Select(m => new InventoryMovementReportRowDto
                {
                    MovementId = m.InventoryMovementId,
                    CreatedAt = m.CreatedAt,
                    MovementType = m.MovementType,
                    ItemId = m.EquipmentItemId,
                    ItemName = m.EquipmentItem != null ? m.EquipmentItem.KalemTanim : string.Empty,
                    ItemCode = m.EquipmentItem != null ? m.EquipmentItem.KalemNo : null,
                    Quantity = m.Quantity,
                    PersonnelId = m.PersonnelId,
                    PersonnelName = m.Personnel != null ? m.Personnel.FullName : null,
                    Reason = m.Reason,
                })
                .ToListAsync();

            var summary = new InventoryMovementReportSummaryDto
            {
                TotalCount = rows.Count,
                QuantityByMovementType = rows
                    .GroupBy(r => r.MovementType)
                    .ToDictionary(
                        g => g.Key,
                        g => g.Sum(r => r.Quantity)),
            };

            return Ok(new InventoryMovementReportDto
            {
                Summary = summary,
                Rows = rows,
            });
        }

        [HttpPost("out")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<InventoryOperationResult>> AssignToPersonnel([FromBody] InventoryOutRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var item = await _context.EquipmentItems
                .Include(i => i.Assignments)
                .FirstOrDefaultAsync(i => i.EquipmentItemID == request.ItemId);

            if (item == null)
            {
                return NotFound("Malzeme bulunamadı.");
            }

            var personnel = await _context.Personnel.FindAsync(request.PersonnelId);
            if (personnel == null)
            {
                return NotFound("Personel bulunamadı.");
            }

            var assignment = await GetOrCreateActiveAssignment(request.ItemId, request.PersonnelId);
            assignment.QuantityRemaining += request.Quantity;
            assignment.Status = "Active";
            assignment.ClosedAt = null;
            assignment.Note = request.Note ?? assignment.Note;

            await _stockService.ApplyWarehouseStockDeltaAsync(item.EquipmentItemID, -request.Quantity, request.LocationId);
            item.AssignedQuantity += request.Quantity;

            var movement = new InventoryMovement
            {
                EquipmentItemId = item.EquipmentItemID,
                PersonnelId = request.PersonnelId,
                MovementType = "OUT",
                Quantity = request.Quantity,
                CreatedBy = ResolveUser(request.PerformedBy),
                Reason = request.Note,
                InventoryAssignment = assignment,
            };

            await PersistWithTransactionAsync(movement);

            var calibrationStatus = _calibrationService.GetCalibrationStatus(item);
            string? calibrationWarningMessage = null;
            if (calibrationStatus == CalibrationStatus.Overdue)
            {
                calibrationWarningMessage = "Bu ekipmanın kalibrasyon süresi geçmiş durumda.";
            }
            else if (calibrationStatus == CalibrationStatus.Unknown)
            {
                calibrationWarningMessage = "Kalibrasyon bilgileri eksik, lütfen kalibrasyon tarihini ve periyodunu kontrol edin.";
            }

            return Ok(BuildOperationResult(item, assignment, movement, calibrationStatus, calibrationWarningMessage));
        }

        [HttpPost("in")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<InventoryOperationResult>> ReturnFromPersonnel([FromBody] InventoryInRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var assignment = await GetActiveAssignment(request.ItemId, request.PersonnelId);
            if (assignment == null || assignment.QuantityRemaining < request.Quantity)
            {
                return BadRequest("Personelde bu kadar zimmet bulunmuyor.");
            }

            var item = await _context.EquipmentItems.FindAsync(request.ItemId);
            if (item == null)
            {
                return NotFound("Malzeme bulunamadı.");
            }

            assignment.QuantityRemaining -= request.Quantity;
            if (assignment.QuantityRemaining == 0)
            {
                assignment.Status = "Returned";
                assignment.ClosedAt = DateTime.UtcNow;
            }

            await _stockService.ApplyWarehouseStockDeltaAsync(item.EquipmentItemID, request.Quantity, request.LocationId);
            item.AssignedQuantity = Math.Max(0, item.AssignedQuantity - request.Quantity);

            var movement = new InventoryMovement
            {
                EquipmentItemId = request.ItemId,
                PersonnelId = request.PersonnelId,
                MovementType = "IN",
                Quantity = request.Quantity,
                CreatedBy = ResolveUser(request.PerformedBy),
                Reason = request.Note,
                InventoryAssignment = assignment,
            };

            await PersistWithTransactionAsync(movement);

            return Ok(BuildOperationResult(item, assignment, movement));
        }

        [HttpPost("scrap")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<InventoryOperationResult>> Scrap([FromBody] InventoryAdjustmentRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var item = await _context.EquipmentItems.FindAsync(request.ItemId);
            if (item == null)
            {
                return NotFound("Malzeme bulunamadı.");
            }

            InventoryAssignment? assignment = null;

            if (request.PersonnelId.HasValue)
            {
                assignment = await GetActiveAssignment(request.ItemId, request.PersonnelId.Value);
                if (assignment == null || assignment.QuantityRemaining < request.Quantity)
                {
                    return BadRequest("Personelde bu kadar zimmet bulunmuyor.");
                }

                assignment.QuantityRemaining -= request.Quantity;
                if (assignment.QuantityRemaining == 0)
                {
                    assignment.Status = "Scrapped";
                    assignment.ClosedAt = DateTime.UtcNow;
                }

                item.AssignedQuantity = Math.Max(0, item.AssignedQuantity - request.Quantity);
            }
            else
            {
                if (item.Stok < request.Quantity)
                {
                    return BadRequest("Depoda yeterli stok yok.");
                }
                await _stockService.ApplyWarehouseStockDeltaAsync(item.EquipmentItemID, -request.Quantity, request.LocationId);
            }

            var movement = new InventoryMovement
            {
                EquipmentItemId = request.ItemId,
                PersonnelId = request.PersonnelId,
                MovementType = "SCRAP",
                Quantity = request.Quantity,
                CreatedBy = ResolveUser(request.PerformedBy),
                Reason = request.Reason,
                InventoryAssignment = assignment,
            };

            await PersistWithTransactionAsync(movement);

            return Ok(BuildOperationResult(item, assignment, movement));
        }

        [HttpPost("lost")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<InventoryOperationResult>> Lost([FromBody] InventoryAdjustmentRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var item = await _context.EquipmentItems.FindAsync(request.ItemId);
            if (item == null)
            {
                return NotFound("Malzeme bulunamadı.");
            }

            InventoryAssignment? assignment = null;

            if (request.PersonnelId.HasValue)
            {
                assignment = await GetActiveAssignment(request.ItemId, request.PersonnelId.Value);
                if (assignment == null || assignment.QuantityRemaining < request.Quantity)
                {
                    return BadRequest("Personelde bu kadar zimmet bulunmuyor.");
                }

                assignment.QuantityRemaining -= request.Quantity;
                if (assignment.QuantityRemaining == 0)
                {
                    assignment.Status = "Lost";
                    assignment.ClosedAt = DateTime.UtcNow;
                }

                item.AssignedQuantity = Math.Max(0, item.AssignedQuantity - request.Quantity);
            }
            else
            {
                if (item.Stok < request.Quantity)
                {
                    return BadRequest("Depoda yeterli stok yok.");
                }

                await _stockService.ApplyWarehouseStockDeltaAsync(item.EquipmentItemID, -request.Quantity, request.LocationId);
            }

            var movement = new InventoryMovement
            {
                EquipmentItemId = request.ItemId,
                PersonnelId = request.PersonnelId,
                MovementType = "LOST",
                Quantity = request.Quantity,
                CreatedBy = ResolveUser(request.PerformedBy),
                Reason = request.Reason,
                InventoryAssignment = assignment,
            };

            await PersistWithTransactionAsync(movement);

            return Ok(BuildOperationResult(item, assignment, movement));
        }

        private InventoryAssignmentDto MapAssignment(InventoryAssignment assignment) =>
            new InventoryAssignmentDto
            {
                AssignmentId = assignment.InventoryAssignmentId,
                ItemId = assignment.EquipmentItemId,
                ItemCode = assignment.EquipmentItem?.KalemNo ?? string.Empty,
                ItemName = assignment.EquipmentItem?.KalemTanim ?? string.Empty,
                PersonnelId = assignment.PersonnelId,
                PersonnelName = assignment.Personnel?.FullName ?? string.Empty,
                QuantityRemaining = assignment.QuantityRemaining,
                Status = assignment.Status,
                AssignedAt = assignment.AssignedAt,
                ClosedAt = assignment.ClosedAt,
                Note = assignment.Note,
            };

        private InventoryMovementDto MapMovement(InventoryMovement movement) =>
            new InventoryMovementDto
            {
                MovementId = movement.InventoryMovementId,
                ItemId = movement.EquipmentItemId,
                ItemCode = movement.EquipmentItem?.KalemNo ?? string.Empty,
                ItemName = movement.EquipmentItem?.KalemTanim ?? string.Empty,
                PersonnelId = movement.PersonnelId,
                PersonnelName = movement.Personnel?.FullName,
                MovementType = movement.MovementType,
                Quantity = movement.Quantity,
                CreatedAt = movement.CreatedAt,
                CreatedBy = movement.CreatedBy,
                Reason = movement.Reason,
            };

        private async Task<InventoryAssignment?> GetActiveAssignment(int itemId, int personnelId) =>
            await _context.InventoryAssignments
                .Include(a => a.EquipmentItem)
                .FirstOrDefaultAsync(a =>
                    a.EquipmentItemId == itemId &&
                    a.PersonnelId == personnelId &&
                    a.Status == "Active" &&
                    a.QuantityRemaining > 0);

        private async Task<InventoryAssignment> GetOrCreateActiveAssignment(int itemId, int personnelId)
        {
            var assignment = await GetActiveAssignment(itemId, personnelId);
            if (assignment != null)
            {
                return assignment;
            }

            assignment = new InventoryAssignment
            {
                EquipmentItemId = itemId,
                PersonnelId = personnelId,
                QuantityRemaining = 0,
                Status = "Active",
                AssignedAt = DateTime.UtcNow,
            };

            _context.InventoryAssignments.Add(assignment);
            return assignment;
        }

        private async Task PersistWithTransactionAsync(InventoryMovement movement)
        {
            await using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                _context.InventoryMovements.Add(movement);
                await _context.SaveChangesAsync();
                await transaction.CommitAsync();
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        private InventoryOperationResult BuildOperationResult(
            EquipmentItem item,
            InventoryAssignment? assignment,
            InventoryMovement movement,
            CalibrationStatus? calibrationStatus = null,
            string? calibrationWarningMessage = null)
        {
            var resolvedStatus = calibrationStatus ??
                                 (item.IsCalibrationRequired
                                     ? _calibrationService.GetCalibrationStatus(item)
                                     : CalibrationStatus.NotRequired);

            return new InventoryOperationResult
            {
                Stock = new StockSnapshotDto
                {
                    ItemId = item.EquipmentItemID,
                    OnHandQuantity = item.Stok,
                    AssignedQuantity = item.AssignedQuantity,
                },
                Assignment = assignment != null ? MapAssignment(assignment) : null,
                Movement = MapMovement(movement),
                CalibrationStatus = resolvedStatus.ToString(),
                CalibrationWarning = !string.IsNullOrWhiteSpace(calibrationWarningMessage),
                CalibrationWarningMessage = calibrationWarningMessage,
            };
        }

        private string ResolveUser(string? provided) =>
            string.IsNullOrWhiteSpace(provided)
                ? (User?.Identity?.Name ?? "system")
                : provided.Trim();
    }

    public class InventoryOutRequest
    {
        [Required]
        public int ItemId { get; set; }

        [Required]
        public int PersonnelId { get; set; }

        [Range(1, int.MaxValue)]
        public int Quantity { get; set; }

        public string? Note { get; set; }

        public string? PerformedBy { get; set; }

        public int? LocationId { get; set; }
    }

    public class InventoryInRequest
    {
        [Required]
        public int ItemId { get; set; }

        [Required]
        public int PersonnelId { get; set; }

        [Range(1, int.MaxValue)]
        public int Quantity { get; set; }

        public string? Note { get; set; }

        public string? PerformedBy { get; set; }

        public int? LocationId { get; set; }
    }

    public class InventoryAdjustmentRequest
    {
        [Required]
        public int ItemId { get; set; }

        public int? PersonnelId { get; set; }

        [Range(1, int.MaxValue)]
        public int Quantity { get; set; }

        public string? Reason { get; set; }

        public string? PerformedBy { get; set; }

        public int? LocationId { get; set; }
    }

    public class InventoryAssignmentDto
    {
        public int AssignmentId { get; set; }
        public int ItemId { get; set; }
        public string ItemCode { get; set; } = string.Empty;
        public string ItemName { get; set; } = string.Empty;
        public int PersonnelId { get; set; }
        public string PersonnelName { get; set; } = string.Empty;
        public int QuantityRemaining { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime AssignedAt { get; set; }
        public DateTime? ClosedAt { get; set; }
        public string? Note { get; set; }
    }

    public class InventoryMovementDto
    {
        public int MovementId { get; set; }
        public int ItemId { get; set; }
        public string ItemCode { get; set; } = string.Empty;
        public string ItemName { get; set; } = string.Empty;
        public int? PersonnelId { get; set; }
        public string? PersonnelName { get; set; }
        public string MovementType { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public DateTime CreatedAt { get; set; }
        public string CreatedBy { get; set; } = string.Empty;
        public string? Reason { get; set; }
    }

    public class StockSnapshotDto
    {
        public int ItemId { get; set; }
        public int OnHandQuantity { get; set; }
        public int AssignedQuantity { get; set; }
    }

    public class InventoryOperationResult
    {
        public StockSnapshotDto Stock { get; set; } = new();
        public InventoryAssignmentDto? Assignment { get; set; }
        public InventoryMovementDto Movement { get; set; } = new();
        public bool CalibrationWarning { get; set; }
        public string? CalibrationWarningMessage { get; set; }
        public string? CalibrationStatus { get; set; }
    }

    public class ScrapLossReportFilterDto
    {
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public string? MovementType { get; set; }
        public int? ItemId { get; set; }
        public int? PersonnelId { get; set; }
    }

    public class ScrapLossReportRowDto
    {
        public int MovementId { get; set; }
        public DateTime CreatedAt { get; set; }
        public string MovementType { get; set; } = string.Empty;
        public int ItemId { get; set; }
        public string ItemName { get; set; } = string.Empty;
        public string ItemCode { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public int? PersonnelId { get; set; }
        public string? PersonnelName { get; set; }
        public string? Reason { get; set; }
    }

    public class LocationListItemDto
    {
        public int LocationId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Code { get; set; }
    }

    public class InventoryMovementReportFilterDto
    {
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public string? MovementTypes { get; set; }
        public int? ItemId { get; set; }
        public int? PersonnelId { get; set; }
    }

    public class InventoryMovementReportRowDto
    {
        public int MovementId { get; set; }
        public DateTime CreatedAt { get; set; }
        public string MovementType { get; set; } = string.Empty;
        public int ItemId { get; set; }
        public string ItemName { get; set; } = string.Empty;
        public string? ItemCode { get; set; }
        public int Quantity { get; set; }
        public int? PersonnelId { get; set; }
        public string? PersonnelName { get; set; }
        public string? Reason { get; set; }
    }

    public class InventoryMovementReportSummaryDto
    {
        public int TotalCount { get; set; }
        public Dictionary<string, int> QuantityByMovementType { get; set; } = new();
    }

    public class InventoryMovementReportDto
    {
        public InventoryMovementReportSummaryDto Summary { get; set; } = new();
        public List<InventoryMovementReportRowDto> Rows { get; set; } = new();
    }

    public class CriticalStockReportDto
    {
        public StockOverviewSummaryDto Summary { get; set; } = new();
        public List<ItemStockSnapshotDto> Items { get; set; } = new();
    }
}
