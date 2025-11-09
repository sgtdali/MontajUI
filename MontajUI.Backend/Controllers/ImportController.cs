// MontajUI.Backend/Controllers/ImportController.cs
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using System.Xml.Linq;

namespace MontajUI.Backend.Controllers
{
[Route("api/[controller]")]
[ApiController]
[Authorize(Roles = "Admin,User")]
public class ImportController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public ImportController(ApplicationDbContext context)
        {
            _context = context;
        }

        // POST: api/import/msproject/5
        [HttpPost("msproject/{projectId}")]
        public async Task<IActionResult> ImportFromMSProject(int projectId, IFormFile file)
        {
            if (file == null || file.Length == 0)
            {
                return BadRequest("Lütfen bir XML dosyası seçin.");
            }

            var project = await _context.Projects
                .Include(p => p.Nodes)
                .Include(p => p.Edges)
                .FirstOrDefaultAsync(p => p.ProjeID == projectId);

            if (project == null)
            {
                return NotFound("Proje bulunamadı.");
            }

            // XML'i oku
            XDocument xDoc;
            try
            {
                using (var stream = file.OpenReadStream())
                {
                    xDoc = await XDocument.LoadAsync(stream, LoadOptions.None, default);
                }
            }
            catch (Exception ex)
            {
                return BadRequest($"XML dosyası okunamadı veya bozuk: {ex.Message}");
            }

            var rootNs = xDoc.Root?.Name.Namespace ?? XNamespace.None;

            // 1. Adım: XML'den Task'ları (Nodelar) oku
            var xmlTasks = xDoc.Descendants(rootNs + "Task")
                .Where(t => (string?)t.Element(rootNs + "Type") == "0" && (string?)t.Element(rootNs + "IsNull") == "0")
                .ToList();
            
            var newNodes = new List<Node>();
            var uidToNodeIdMap = new Dictionary<string, string>(); // XML UID'sini yeni NodeID ile eşle

            var rng = new Random();
            foreach (var task in xmlTasks)
            {
                string xmlUID = (string?)task.Element(rootNs + "UID") ?? string.Empty;
                string xmlText1 = (string?)task.Element(rootNs + "Text1") ?? string.Empty; // Bizim özel NodeID'mizi sakladığımız yer

                string newNodeId = !string.IsNullOrEmpty(xmlText1) ? xmlText1 : $"node_{Guid.NewGuid()}";
                
                newNodes.Add(new Node
                {
                    NodeID = newNodeId,
                    ProjeID = projectId,
                    NodeAdi = (string?)task.Element(rootNs + "Name") ?? "İsimsiz Görev",
                    Tip = "custom",
                    X_Pozisyonu = (decimal)rng.Next(100, 800),
                    Y_Pozisyonu = (decimal)rng.Next(100, 600)
                });
                
                if (!string.IsNullOrEmpty(xmlUID))
                {
                    uidToNodeIdMap[xmlUID] = newNodeId;
                }
            }

            // 2. Adım: XML'den Link'leri (Edge'ler) oku
            var xmlLinks = xDoc.Descendants(rootNs + "PredecessorLink").Descendants(rootNs + "Link").ToList();
            var newEdges = new List<Edge>();

            foreach (var link in xmlLinks)
            {
                string sourceUID = (string?)link.Element(rootNs + "PredecessorUID") ?? string.Empty;
                string targetUID = (string?)link.Element(rootNs + "SuccessorUID") ?? string.Empty;

                if (uidToNodeIdMap.TryGetValue(sourceUID, out string sourceNodeId) &&
                    uidToNodeIdMap.TryGetValue(targetUID, out string targetNodeId))
                {
                    newEdges.Add(new Edge
                    {
                        EdgeID = $"edge_{Guid.NewGuid()}",
                        ProjeID = projectId,
                        KaynakNodeID = sourceNodeId,
                        HedefNodeID = targetNodeId
                    });
                }
            }

            // 3. Adım: Veritabanını Güncelle (Eskileri sil, yenileri ekle)
            using (var transaction = await _context.Database.BeginTransactionAsync())
            {
                try
                {
                    _context.Nodes.RemoveRange(project.Nodes);
                    _context.Edges.RemoveRange(project.Edges);
                    await _context.SaveChangesAsync();

                    await _context.Nodes.AddRangeAsync(newNodes);
                    await _context.Edges.AddRangeAsync(newEdges);
                    await _context.SaveChangesAsync();
                    
                    await transaction.CommitAsync();
                }
                catch (Exception ex)
                {
                    await transaction.RollbackAsync();
                    return StatusCode(500, $"Veritabanı güncellenirken hata oluştu: {ex.Message}");
                }
            }

            return Ok(new { Nodes = newNodes, Edges = newEdges });
        }
    }
}
