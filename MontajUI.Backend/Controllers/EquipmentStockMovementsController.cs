using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;
using System;
using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using System.Linq;
using System.Threading.Tasks;

namespace MontajUI.Backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class EquipmentStockMovementsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public EquipmentStockMovementsController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<EquipmentStockMovementDto[]>> GetMovements()
        {
            var movements = await _context.EquipmentStockMovements
                .Include(m => m.EquipmentItem)
                .OrderByDescending(m => m.Timestamp)
                .Take(250)
                .ToArrayAsync();

            return Ok(movements.Select(MapToDto).ToArray());
        }

        [HttpPost]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<EquipmentStockMovementDto>> CreateMovement(CreateEquipmentStockMovementRequest request)
        {
            if (!TryNormalizeMovementType(request.MovementType, out var normalizedType))
            {
                return BadRequest("Geçersiz hareket tipi.");
            }

            if (request.Quantity <= 0)
            {
                return BadRequest("Miktar pozitif olmalıdır.");
            }

            if (string.IsNullOrWhiteSpace(request.UserName))
            {
                return BadRequest("Kullanıcı adı gerekli.");
            }

            var product = await _context.EquipmentItems.FindAsync(request.EquipmentItemId);
            if (product == null)
            {
                return NotFound("Malzeme bulunamadı.");
            }

            var nextStock = normalizedType == "entry"
                ? product.Stok + request.Quantity
                : Math.Max(0, product.Stok - request.Quantity);

            product.Stok = nextStock;

            var movement = new EquipmentStockMovement
            {
                EquipmentItemID = product.EquipmentItemID,
                MovementType = normalizedType,
                Quantity = request.Quantity,
                Reason = request.Reason?.Trim() ?? string.Empty,
                UserName = request.UserName.Trim(),
                Timestamp = DateTime.UtcNow,
                EquipmentItem = product,
            };

            _context.EquipmentStockMovements.Add(movement);
            await _context.SaveChangesAsync();

            return Ok(MapToDto(movement));
        }

        private static bool TryNormalizeMovementType(string? input, out string normalized)
        {
            var candidate = (input ?? string.Empty).Trim().ToLowerInvariant();
            if (candidate == "entry" || candidate == "exit" || candidate == "scrap")
            {
                normalized = candidate;
                return true;
            }

            normalized = string.Empty;
            return false;
        }

        private static EquipmentStockMovementDto MapToDto(EquipmentStockMovement movement)
        {
            var localTime = movement.Timestamp.ToLocalTime();
            return new EquipmentStockMovementDto
            {
                Id = movement.EquipmentStockMovementID,
                ProductId = movement.EquipmentItemID,
                ProductName = movement.EquipmentItem?.KalemTanim ?? string.Empty,
                Sku = movement.EquipmentItem?.KalemNo ?? string.Empty,
                Type = movement.MovementType,
                Quantity = movement.Quantity,
                Reason = movement.Reason,
                User = movement.UserName,
                Date = localTime.ToString("dd.MM.yyyy"),
                Time = localTime.ToString("HH:mm"),
            };
        }
    }

    public class CreateEquipmentStockMovementRequest
    {
        [Required]
        [JsonPropertyName("equipmentItemId")]
        public int EquipmentItemId { get; set; }

        [Required]
        [MaxLength(20)]
        [JsonPropertyName("type")]
        public string MovementType { get; set; } = string.Empty;

        [Required]
        [Range(1, int.MaxValue)]
        public int Quantity { get; set; }

        [Required]
        [MaxLength(500)]
        [JsonPropertyName("reason")]
        public string Reason { get; set; } = string.Empty;

        [Required]
        [MaxLength(150)]
        [JsonPropertyName("user")]
        public string UserName { get; set; } = string.Empty;
    }

    public class EquipmentStockMovementDto
    {
        public int Id { get; set; }
        public int ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public string Sku { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public string Reason { get; set; } = string.Empty;
        public string User { get; set; } = string.Empty;
        public string Date { get; set; } = string.Empty;
        public string Time { get; set; } = string.Empty;
    }
}
