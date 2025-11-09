using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;
using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Threading.Tasks;

namespace MontajUI.Backend.Controllers
{
[Route("api/[controller]")]
[ApiController]
[Authorize(Roles = "Admin,User")]
public class InstructionsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public InstructionsController(ApplicationDbContext context)
        {
            _context = context;
        }

        private string? GetCurrentUsername()
        {
            return User?.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
                   ?? User?.Identity?.Name;
        }

        // GET: api/instructions
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Instruction>>> GetInstructions()
        {
            var list = await _context.Instructions
                .OrderByDescending(i => i.OlusturmaTarihi)
                .ThenBy(i => i.TalimatNo)
                .ToListAsync();

            return Ok(list);
        }

        // GET: api/instructions/5
        [HttpGet("{id:int}")]
        public async Task<ActionResult<Instruction>> GetInstruction(int id)
        {
            var instruction = await _context.Instructions.FindAsync(id);
            if (instruction == null)
            {
                return NotFound();
            }

            return Ok(instruction);
        }

        // POST: api/instructions
        [HttpPost]
        public async Task<ActionResult<Instruction>> CreateInstruction(InstructionRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var instruction = new Instruction
            {
                TalimatNo = request.TalimatNo.Trim(),
                TalimatAdi = request.TalimatAdi.Trim(),
                OlusturmaTarihi = DateTime.UtcNow,
                Olusturan = GetCurrentUsername()
            };

            _context.Instructions.Add(instruction);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetInstruction), new { id = instruction.InstructionID }, instruction);
        }

        // PUT: api/instructions/5
        [HttpPut("{id:int}")]
        public async Task<IActionResult> UpdateInstruction(int id, InstructionRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var existing = await _context.Instructions.FindAsync(id);
            if (existing == null)
            {
                return NotFound();
            }

            existing.TalimatNo = request.TalimatNo.Trim();
            existing.TalimatAdi = request.TalimatAdi.Trim();

            await _context.SaveChangesAsync();

            return NoContent();
        }

        // DELETE: api/instructions/5
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteInstruction(int id)
        {
            var existing = await _context.Instructions.FindAsync(id);
            if (existing == null)
            {
                return NotFound();
            }

            _context.Instructions.Remove(existing);
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }

    public class InstructionRequest
    {
        [System.ComponentModel.DataAnnotations.Required]
        [System.ComponentModel.DataAnnotations.MaxLength(50)]
        public string TalimatNo { get; set; } = null!;

        [System.ComponentModel.DataAnnotations.Required]
        [System.ComponentModel.DataAnnotations.MaxLength(200)]
        public string TalimatAdi { get; set; } = null!;
    }
}
