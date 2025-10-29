using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace MontajUI.Backend.Controllers
{
    // Bu DTO'lar, React Flow'dan gelen ve React Flow'a giden verinin
    // tam olarak nasıl görüneceğini tanımlar.
    public class FlowDataDto
    {
        public List<Node> Nodes { get; set; } = new List<Node>();
        public List<Edge> Edges { get; set; } = new List<Edge>();
    }

    [Route("api/[controller]")]
    [ApiController]
    public class FlowController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public FlowController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/flow/5
        // Bir projeye ait tüm node'ları ve edge'leri yükler
        [HttpGet("{projectId}")]
        public async Task<ActionResult<FlowDataDto>> GetFlow(int projectId)
        {
            var projectExists = await _context.Projects.AnyAsync(p => p.ProjeID == projectId);
            if (!projectExists)
            {
                return NotFound("Proje bulunamadı.");
            }

            var nodes = await _context.Nodes
                .Where(n => n.ProjeID == projectId)
                .ToListAsync();

            var edges = await _context.Edges
                .Where(e => e.ProjeID == projectId)
                .ToListAsync();

            var flowData = new FlowDataDto
            {
                Nodes = nodes,
                Edges = edges
            };

            return Ok(flowData);
        }

        // POST: api/flow/5
        // Bir projenin tüm node ve edge'lerini kaydeder
        // Bu, "toplu kaydetme" (upsert) işlemi yapar
        [HttpPost("{projectId}")]
        public async Task<IActionResult> SaveFlow(int projectId, [FromBody] FlowDataDto flowData)
        {
            var project = await _context.Projects
                .Include(p => p.Nodes) // Mevcut nodeları yükle
                .Include(p => p.Edges) // Mevcut edgeleri yükle
                .FirstOrDefaultAsync(p => p.ProjeID == projectId);

            if (project == null)
            {
                return NotFound("Proje bulunamadı.");
            }

            // --- Node'ları Güncelle (Upsert) ---
            
            // Gelen listede olmayanları veritabanından sil
            var nodesToDelete = project.Nodes.Where(n_db => !flowData.Nodes.Any(n_new => n_new.NodeID == n_db.NodeID)).ToList();
            _context.Nodes.RemoveRange(nodesToDelete);

            foreach (var newNode in flowData.Nodes)
            {
                var existingNode = project.Nodes.FirstOrDefault(n => n.NodeID == newNode.NodeID);
                if (existingNode != null)
                {
                    // Varsa güncelle
                    existingNode.NodeAdi = newNode.NodeAdi;
                    existingNode.Tip = newNode.Tip;
                    existingNode.X_Pozisyonu = newNode.X_Pozisyonu;
                    existingNode.Y_Pozisyonu = newNode.Y_Pozisyonu;
                }
                else
                {
                    // Yoksa ekle
                    newNode.ProjeID = projectId; // ProjeID'yi ayarla
                    _context.Nodes.Add(newNode);
                }
            }

            // --- Edge'leri Güncelle (Upsert) ---

            // Gelen listede olmayanları sil
            var edgesToDelete = project.Edges.Where(e_db => !flowData.Edges.Any(e_new => e_new.EdgeID == e_db.EdgeID)).ToList();
            _context.Edges.RemoveRange(edgesToDelete);

            foreach (var newEdge in flowData.Edges)
            {
                var existingEdge = project.Edges.FirstOrDefault(e => e.EdgeID == newEdge.EdgeID);
                if (existingEdge != null)
                {
                    // Varsa güncelle (genellikle edge'ler güncellenmez ama ID'leri aynı kalır)
                    existingEdge.KaynakNodeID = newEdge.KaynakNodeID;
                    existingEdge.HedefNodeID = newEdge.HedefNodeID;
                }
                else
                {
                    // Yoksa ekle
                    newEdge.ProjeID = projectId; // ProjeID'yi ayarla
                    _context.Edges.Add(newEdge);
                }
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "Akış başarıyla kaydedildi." });
        }
    }
}
