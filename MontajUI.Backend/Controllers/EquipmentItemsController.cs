using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace MontajUI.Backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class EquipmentItemsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public EquipmentItemsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/equipmentitems
        [HttpGet]
        public async Task<ActionResult<IEnumerable<EquipmentItem>>> GetEquipmentItems()
        {
            var items = await _context.EquipmentItems
                .OrderBy(item => item.SiraNo)
                .ThenBy(item => item.KalemNo)
                .ToListAsync();

            return Ok(items);
        }

        // GET: api/equipmentitems/5
        [HttpGet("{id:int}")]
        public async Task<ActionResult<EquipmentItem>> GetEquipmentItem(int id)
        {
            var item = await _context.EquipmentItems.FindAsync(id);
            if (item == null)
            {
                return NotFound();
            }

            return Ok(item);
        }

        // POST: api/equipmentitems
        [HttpPost]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<EquipmentItem>> CreateEquipmentItem(EquipmentItemRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var newItem = new EquipmentItem
            {
                SiraNo = request.SiraNo,
                KalemNo = request.KalemNo.Trim(),
                KalemTanim = request.KalemTanim.Trim(),
                OlcuAciklama = request.OlcuAciklama.Trim()
            };

            _context.EquipmentItems.Add(newItem);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetEquipmentItem), new { id = newItem.EquipmentItemID }, newItem);
        }

        // PUT: api/equipmentitems/5
        [HttpPut("{id:int}")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<IActionResult> UpdateEquipmentItem(int id, EquipmentItemRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var existing = await _context.EquipmentItems.FindAsync(id);
            if (existing == null)
            {
                return NotFound();
            }

            existing.SiraNo = request.SiraNo;
            existing.KalemNo = request.KalemNo.Trim();
            existing.KalemTanim = request.KalemTanim.Trim();
            existing.OlcuAciklama = request.OlcuAciklama.Trim();

            await _context.SaveChangesAsync();

            return NoContent();
        }

        // DELETE: api/equipmentitems/5
        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<IActionResult> DeleteEquipmentItem(int id)
        {
            var existing = await _context.EquipmentItems.FindAsync(id);
            if (existing == null)
            {
                return NotFound();
            }

            _context.EquipmentItems.Remove(existing);
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }

    public class EquipmentItemRequest
    {
        [System.ComponentModel.DataAnnotations.Range(0, int.MaxValue)]
        public int SiraNo { get; set; }

        [System.ComponentModel.DataAnnotations.Required]
        [System.ComponentModel.DataAnnotations.MaxLength(50)]
        public string KalemNo { get; set; } = null!;

        [System.ComponentModel.DataAnnotations.Required]
        [System.ComponentModel.DataAnnotations.MaxLength(200)]
        public string KalemTanim { get; set; } = null!;

        [System.ComponentModel.DataAnnotations.Required]
        [System.ComponentModel.DataAnnotations.MaxLength(200)]
        public string OlcuAciklama { get; set; } = null!;
    }
}
