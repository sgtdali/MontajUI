using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;
using System.ComponentModel.DataAnnotations;

namespace MontajUI.Backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class SuppliersController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public SuppliersController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<Supplier>>> GetSuppliers([FromQuery] bool includeInactive = false)
        {
            var query = _context.Suppliers.AsNoTracking();
            if (!includeInactive)
            {
                query = query.Where(s => s.IsActive);
            }

            var suppliers = await query
                .OrderBy(s => s.Name)
                .ToListAsync();

            return Ok(suppliers);
        }

        [HttpPost]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<Supplier>> CreateSupplier(SupplierRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var normalizedName = request.Name.Trim();
            var exists = await _context.Suppliers.AnyAsync(s => s.Name == normalizedName);
            if (exists)
            {
                return Conflict("Aynı isimde tedarikçi zaten mevcut.");
            }

            var supplier = new Supplier
            {
                Name = normalizedName,
                ContactName = request.ContactName?.Trim(),
                Phone = request.Phone?.Trim(),
                Email = request.Email?.Trim(),
                Address = request.Address?.Trim(),
                Notes = request.Notes?.Trim(),
                IsActive = request.IsActive
            };

            _context.Suppliers.Add(supplier);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetSuppliers), new { id = supplier.SupplierId }, supplier);
        }

        [HttpPut("{id:int}")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<IActionResult> UpdateSupplier(int id, SupplierRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var supplier = await _context.Suppliers.FindAsync(id);
            if (supplier == null)
            {
                return NotFound();
            }

            supplier.Name = request.Name.Trim();
            supplier.ContactName = request.ContactName?.Trim();
            supplier.Phone = request.Phone?.Trim();
            supplier.Email = request.Email?.Trim();
            supplier.Address = request.Address?.Trim();
            supplier.Notes = request.Notes?.Trim();
            supplier.IsActive = request.IsActive;

            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteSupplier(int id)
        {
            var supplier = await _context.Suppliers.FindAsync(id);
            if (supplier == null)
            {
                return NotFound();
            }

            _context.Suppliers.Remove(supplier);
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }

    public class SupplierRequest
    {
        [Required]
        [MaxLength(200)]
        public string Name { get; set; } = null!;

        [MaxLength(200)]
        public string? ContactName { get; set; }

        [MaxLength(120)]
        public string? Phone { get; set; }

        [MaxLength(200)]
        public string? Email { get; set; }

        [MaxLength(400)]
        public string? Address { get; set; }

        [MaxLength(4000)]
        public string? Notes { get; set; }

        public bool IsActive { get; set; } = true;
    }
}
