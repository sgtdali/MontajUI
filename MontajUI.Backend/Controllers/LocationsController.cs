using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;

namespace MontajUI.Backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class LocationsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public LocationsController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<LocationDto>>> Get()
        {
            var locations = await _context.InventoryLocations
                .OrderBy(l => l.Code)
                .Select(l => new LocationDto(l.InventoryLocationID, l.Code, l.Description))
                .ToListAsync();

            return Ok(locations);
        }

        [HttpPost]
        public async Task<ActionResult<LocationDto>> Create(CreateLocationRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Code))
            {
                return BadRequest("Lokasyon kodu gerekli.");
            }

            var normalizedCode = request.Code.Trim();
            var exists = await _context.InventoryLocations
                .AnyAsync(l => l.Code.ToUpper() == normalizedCode.ToUpper());
            if (exists)
            {
                return Conflict("Bu kod ile tanımlı bir lokasyon zaten var.");
            }

            var location = new InventoryLocation
            {
                Code = normalizedCode,
                Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim(),
            };

            _context.InventoryLocations.Add(location);
            await _context.SaveChangesAsync();

            var dto = new LocationDto(location.InventoryLocationID, location.Code, location.Description);
            return CreatedAtAction(nameof(Get), null, dto);
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, UpdateLocationRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Code))
            {
                return BadRequest("Lokasyon kodu gerekli.");
            }

            var location = await _context.InventoryLocations.FindAsync(id);
            if (location == null)
            {
                return NotFound();
            }

            var normalizedCode = request.Code.Trim();
            var conflict = await _context.InventoryLocations
                .AnyAsync(l => l.InventoryLocationID != id && l.Code.ToUpper() == normalizedCode.ToUpper());
            if (conflict)
            {
                return Conflict("Bu kod ile tanımlı bir lokasyon zaten var.");
            }

            location.Code = normalizedCode;
            location.Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();

            await _context.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var location = await _context.InventoryLocations.FindAsync(id);
            if (location == null)
            {
                return NotFound();
            }

            var hasItems = await _context.EquipmentItems
                .AnyAsync(e => (e.Lokasyon ?? string.Empty) == location.Code);
            if (hasItems)
            {
                return BadRequest("Bu lokasyonda ürün bulunduğu için silinemez.");
            }

            _context.InventoryLocations.Remove(location);
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }

    public record LocationDto(int LocationId, string Code, string? Description);

    public class CreateLocationRequest
    {
        public string Code { get; set; } = null!;
        public string? Description { get; set; }
    }

    public class UpdateLocationRequest : CreateLocationRequest
    {
    }
}
