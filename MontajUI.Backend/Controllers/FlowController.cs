using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace MontajUI.Backend.Controllers
{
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

        [HttpGet("{projectId}")]
        public async Task<ActionResult<FlowDataDto>> GetFlow(int projectId, [FromQuery] string? parentNodeId)
        {
            var projectExists = await _context.Projects.AnyAsync(p => p.ProjeID == projectId);
            if (!projectExists)
            {
                return NotFound("Proje bulunamadı.");
            }

            var nodes = await _context.Nodes
                .Where(n => n.ProjeID == projectId && n.ParentNodeId == parentNodeId)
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

        [HttpPost("{projectId}")]
        public async Task<IActionResult> SaveFlow(int projectId, [FromBody] FlowDataDto flowData)
        {
            var project = await _context.Projects
                .Include(p => p.Nodes)
                .Include(p => p.Edges)
                .FirstOrDefaultAsync(p => p.ProjeID == projectId);

            if (project == null)
            {
                return NotFound("Proje bulunamadı.");
            }

            var currentParentId = flowData.Nodes.FirstOrDefault()?.ParentNodeId;

            var nodesToDelete = project.Nodes
                .Where(n => n.ParentNodeId == currentParentId)
                .Where(n => !flowData.Nodes.Any(nNew => nNew.NodeID == n.NodeID))
                .ToList();
            _context.Nodes.RemoveRange(nodesToDelete);

            foreach (var newNode in flowData.Nodes)
            {
                var existingNode = project.Nodes.FirstOrDefault(n => n.NodeID == newNode.NodeID);
                if (existingNode != null)
                {
                    existingNode.NodeAdi = newNode.NodeAdi;
                    existingNode.Tip = newNode.Tip;
                    existingNode.X_Pozisyonu = newNode.X_Pozisyonu;
                    existingNode.Y_Pozisyonu = newNode.Y_Pozisyonu;
                    existingNode.ParentNodeId = newNode.ParentNodeId;
                }
                else
                {
                    newNode.ProjeID = projectId;
                    _context.Nodes.Add(newNode);
                }
            }

            var edgesToDelete = project.Edges
                .Where(e => !flowData.Edges.Any(eNew => eNew.EdgeID == e.EdgeID))
                .ToList();
            _context.Edges.RemoveRange(edgesToDelete);

            foreach (var newEdge in flowData.Edges)
            {
                var existingEdge = project.Edges.FirstOrDefault(e => e.EdgeID == newEdge.EdgeID);
                if (existingEdge != null)
                {
                    existingEdge.KaynakNodeID = newEdge.KaynakNodeID;
                    existingEdge.HedefNodeID = newEdge.HedefNodeID;
                }
                else
                {
                    newEdge.ProjeID = projectId;
                    _context.Edges.Add(newEdge);
                }
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "Akış başarıyla kaydedildi." });
        }
    }
}
