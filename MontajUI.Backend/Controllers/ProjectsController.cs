using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;
using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

namespace MontajUI.Backend.Controllers
{
[Route("api/[controller]")]
[ApiController]
[Authorize(Roles = "Admin,User")]
public class ProjectsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public ProjectsController(ApplicationDbContext context)
        {
            _context = context;
        }

        private string? GetCurrentUsername()
        {
            return User?.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
                   ?? User?.FindFirst(ClaimTypes.Name)?.Value
                   ?? User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        }

        // GET: api/projects
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Project>>> GetProjects()
        {
            return await _context.Projects.ToListAsync();
        }

        // POST: api/projects
        [HttpPost]
        public async Task<ActionResult<Project>> PostProject([FromBody] ProjectCreateRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.ProjeAdi))
            {
                return BadRequest("Proje adı boş olamaz.");
            }

            var now = DateTime.UtcNow;
            var username = GetCurrentUsername();

            var newProject = new Project
            {
                ProjeAdi = request.ProjeAdi,
                OlusturmaTarihi = now,
                OlusturanKullanici = username,
                SonDuzenlemeTarihi = now,
                SonDuzenleyenKullanici = username
            };

            _context.Projects.Add(newProject);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetProject), new { id = newProject.ProjeID }, newProject);
        }

        // GET: api/projects/5
        [HttpGet("{id}")]
        public async Task<ActionResult<Project>> GetProject(int id)
        {
            var project = await _context.Projects.FindAsync(id);

            if (project == null)
            {
                return NotFound();
            }

            return project;
        }

        // DELETE: api/projects/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteProject(int id)
        {
            var project = await _context.Projects.FindAsync(id);
            if (project == null)
            {
                return NotFound();
            }

            var relatedNodes = await _context.Nodes.Where(n => n.ProjeID == id).ToListAsync();
            _context.Nodes.RemoveRange(relatedNodes);

            var relatedEdges = await _context.Edges.Where(e => e.ProjeID == id).ToListAsync();
            _context.Edges.RemoveRange(relatedEdges);

            _context.Projects.Remove(project);
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }

    public class ProjectCreateRequest
    {
        public string ProjeAdi { get; set; } = null!;
    }
}
