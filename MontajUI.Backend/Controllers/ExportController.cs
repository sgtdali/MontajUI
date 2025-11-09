// MontajUI.Backend/Controllers/ExportController.cs
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;
using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Xml.Linq;

namespace MontajUI.Backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Admin,User")]
    public class ExportController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public ExportController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/export/msproject/5
        [HttpGet("msproject/{projectId}")]
        public async Task<IActionResult> ExportToMSProject(int projectId)
        {
            var project = await _context.Projects
                .Include(p => p.Nodes)
                .Include(p => p.Edges)
                .FirstOrDefaultAsync(p => p.ProjeID == projectId);

            if (project == null)
            {
                return NotFound("Proje bulunamadı.");
            }

            // XML'i C# ile oluştur (System.Xml.Linq kullanarak)
            XNamespace ns = "[http://schemas.microsoft.com/project/2003/addins/new](http://schemas.microsoft.com/project/2003/addins/new)";
            var xDoc = new XDocument(
                new XElement(ns + "Project",
                    new XElement(ns + "Tasks",
                        // Önce bir "Özet Görev" (Proje Ana Görevi) ekle
                        new XElement(ns + "Task",
                            new XElement(ns + "UID", "1"),
                            new XElement(ns + "ID", "1"),
                            new XElement(ns + "Name", project.ProjeAdi),
                            new XElement(ns + "Type", "1"), // 1 = Proje Özeti
                            new XElement(ns + "IsNull", "0")
                        ),
                        // Nodları Görev (Task) olarak ekle
                        project.Nodes.Select((node, index) =>
                            new XElement(ns + "Task",
                                new XElement(ns + "UID", (index + 2).ToString()), // 1'i proje için kullandık
                                new XElement(ns + "ID", (index + 2).ToString()),
                                new XElement(ns + "Name", node.NodeAdi),
                                new XElement(ns + "Type", "0"), // 0 = Normal Görev
                                new XElement(ns + "IsNull", "0"),
                                // MS Project'in node ID'mizi (string) saklaması için bir Text alanı kullan
                                new XElement(ns + "Text1", node.NodeID) 
                            )
                        )
                    ),
                    new XElement(ns + "PredecessorLink",
                        // Edge'leri (kenarları) Öncül İlişki olarak ekle
                        project.Edges.Select((edge, index) =>
                        {
                            // Node'un string ID'sini (Text1) kullanarak Task'in UID'sini bul
                            var sourceNode = project.Nodes.FirstOrDefault(n => n.NodeID == edge.KaynakNodeID);
                            var targetNode = project.Nodes.FirstOrDefault(n => n.NodeID == edge.HedefNodeID);

                            if (sourceNode == null || targetNode == null)
                            {
                                return null; // Kayıp node varsa bu edge'i atla
                            }

                            // Node listesindeki sırasına göre UID'yi bul
                            var sourceNodeUID = project.Nodes.ToList().IndexOf(sourceNode) + 2;
                            var targetNodeUID = project.Nodes.ToList().IndexOf(targetNode) + 2;

                            return new XElement(ns + "Link",
                                new XElement(ns + "LinkID", (index + 1).ToString()),
                                // Predecessor = Kaynak Node
                                new XElement(ns + "PredecessorUID", sourceNodeUID.ToString()),
                                // Successor = Hedef Node
                                new XElement(ns + "SuccessorUID", targetNodeUID.ToString()),
                                new XElement(ns + "Type", "1") // 1 = Finish-to-Start (FS)
                            );
                        }).Where(x => x != null) // Null olanları (kayıp nodeları) filtrele
                    )
                )
            );

            // XML'i bir byte dizisine dönüştür
            var stream = new MemoryStream();
            xDoc.Save(stream);
            stream.Position = 0;

            // Dosyayı XML olarak indir
            return File(stream, "application/xml", $"{project.ProjeAdi}.xml");
        }
    }
}
