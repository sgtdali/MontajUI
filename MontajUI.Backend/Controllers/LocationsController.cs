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
            var locations = await _context.Locations
                .AsNoTracking()
                .Where(l => l.IsActive)
                .OrderBy(l => l.Code ?? l.Name)
                .Select(l => new LocationDto(
                    l.LocationId,
                    l.Code ?? l.Name,
                    l.Description,
                    l.Name))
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
            var exists = await _context.Locations
                .AnyAsync(l => l.Code != null && l.Code.ToUpper() == normalizedCode.ToUpper());
            if (exists)
            {
                return Conflict("Bu kod ile tanımlı bir lokasyon zaten var.");
            }

            var location = new Location
            {
                Code = normalizedCode,
                Name = string.IsNullOrWhiteSpace(request.Name) ? normalizedCode : request.Name.Trim(),
                Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim(),
                IsActive = true,
            };

            _context.Locations.Add(location);
            await _context.SaveChangesAsync();

            var dto = new LocationDto(location.LocationId, location.Code, location.Description, location.Name);
            return CreatedAtAction(nameof(Get), null, dto);
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, UpdateLocationRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Code))
            {
                return BadRequest("Lokasyon kodu gerekli.");
            }

            var location = await _context.Locations.FindAsync(id);
            if (location == null)
            {
                return NotFound();
            }

            var normalizedCode = request.Code.Trim();
            var conflict = await _context.Locations
                .AnyAsync(l => l.LocationId != id && l.Code != null && l.Code.ToUpper() == normalizedCode.ToUpper());
            if (conflict)
            {
                return Conflict("Bu kod ile tanımlı bir lokasyon zaten var.");
            }

            location.Code = normalizedCode;
            location.Name = string.IsNullOrWhiteSpace(request.Name) ? normalizedCode : request.Name.Trim();
            location.Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();

            await _context.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var location = await _context.Locations.FindAsync(id);
            if (location == null)
            {
                return NotFound();
            }

            var hasStock = await _context.ItemLocationStocks
                .AnyAsync(ls => ls.LocationId == id);
            if (hasStock)
            {
                return BadRequest("Bu lokasyonda stok bulunduğu için silinemez.");
            }

            var hasSessions = await _context.InventoryCountSessions
                .AnyAsync(s => s.LocationId == id);
            if (hasSessions)
            {
                return BadRequest("Bu lokasyonda sayım oturumları olduğu için silinemez.");
            }

            _context.Locations.Remove(location);
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }

    public record LocationDto(int LocationId, string Code, string? Description, string Name);

    public class CreateLocationRequest
    {
        public string Code { get; set; } = null!;
        public string? Name { get; set; }
        public string? Description { get; set; }
    }

    public class UpdateLocationRequest : CreateLocationRequest
    {
    }
}
