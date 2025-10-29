using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace MontajUI.Backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ProjectsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public ProjectsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/projects
        // ProjectList.tsx'in tüm projeleri çekmesi için
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Project>>> GetProjects()
        {
            return await _context.Projects.ToListAsync();
        }

        // POST: api/projects
        // ProjectList.tsx'in "Yeni Proje Oluştur" butonu için
        // Basitlik için şimdilik sadece proje adını alıyoruz
        [HttpPost]
        public async Task<ActionResult<Project>> PostProject([FromBody] ProjectCreateRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.ProjeAdi))
            {
                return BadRequest("Proje adı boş olamaz.");
            }

            var newProject = new Project
            {
                ProjeAdi = request.ProjeAdi,
                OlusturmaTarihi = DateTime.UtcNow
            };

            _context.Projects.Add(newProject);
            await _context.SaveChangesAsync();

            // Oluşturulan projeyi tüm bilgileriyle geri dön
            return CreatedAtAction(nameof(GetProject), new { id = newProject.ProjeID }, newProject);
        }

        // GET: api/projects/5
        // (Helper endpoint, CreatedAtAction için gerekli)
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
    }

    // POST isteği için basit bir DTO (Data Transfer Object)
    public class ProjectCreateRequest
    {
        public string ProjeAdi { get; set; } = null!;
    }
}
