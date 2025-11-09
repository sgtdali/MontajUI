using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Threading.Tasks;

namespace MontajUI.Backend.Controllers
{
    public class NodeDto
    {
        public string NodeID { get; set; } = null!;
        public string Tip { get; set; } = null!;
        public string NodeAdi { get; set; } = null!;
        public decimal X_Pozisyonu { get; set; }
        public decimal Y_Pozisyonu { get; set; }
        public string? ParentNodeId { get; set; }
        public string? DataJson { get; set; }
    }

    public class EdgeDto
    {
        public string EdgeID { get; set; } = null!;
        public string KaynakNodeID { get; set; } = null!;
        public string HedefNodeID { get; set; } = null!;
        public string? DataJson { get; set; }
    }

    public class FlowDataDto
    {
        public List<NodeDto> Nodes { get; set; } = new List<NodeDto>();
        public List<EdgeDto> Edges { get; set; } = new List<EdgeDto>();
    }

[Route("api/[controller]")]
[ApiController]
[Authorize(Roles = "Admin,User")]
public class FlowController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public FlowController(ApplicationDbContext context)
        {
            _context = context;
        }

        private string? GetCurrentUsername()
        {
            return User?.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
                   ?? User?.FindFirst(ClaimTypes.Name)?.Value
                   ?? User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        }

        [HttpGet("{projectId}")]
        public async Task<ActionResult<FlowDataDto>> GetFlow(int projectId, [FromQuery] string? parentNodeId)
        {
            var projectExists = await _context.Projects.AnyAsync(p => p.ProjeID == projectId);
            if (!projectExists)
            {
                return NotFound("Proje bulunamadı.");
            }

            var normalizedParentId = string.IsNullOrWhiteSpace(parentNodeId)
                ? null
                : parentNodeId;

            List<Node> nodes;
            if (normalizedParentId is null)
            {
                nodes = await _context.Nodes
                    .Where(n => n.ProjeID == projectId)
                    .ToListAsync();
            }
            else
            {
                nodes = await _context.Nodes
                    .Where(n => n.ProjeID == projectId && n.ParentNodeId == normalizedParentId)
                    .ToListAsync();
            }
            var nodeIds = nodes.Select(n => n.NodeID).ToHashSet(StringComparer.OrdinalIgnoreCase);

            var edges = await _context.Edges
                .Where(e => e.ProjeID == projectId)
                .ToListAsync();

            edges = edges
                .Where(e => nodeIds.Contains(e.KaynakNodeID) && nodeIds.Contains(e.HedefNodeID))
                .ToList();

            var flowData = new FlowDataDto
            {
                Nodes = nodes.Select(n => new NodeDto
                {
                    NodeID = n.NodeID,
                    Tip = n.Tip,
                    NodeAdi = n.NodeAdi,
                    X_Pozisyonu = n.X_Pozisyonu,
                    Y_Pozisyonu = n.Y_Pozisyonu,
                    ParentNodeId = n.ParentNodeId,
                    DataJson = n.DataJson
                }).ToList(),
                Edges = edges.Select(e => new EdgeDto
                {
                    EdgeID = e.EdgeID,
                    KaynakNodeID = e.KaynakNodeID,
                    HedefNodeID = e.HedefNodeID,
                    DataJson = e.DataJson
                }).ToList()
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

            var nodeIds = flowData.Nodes.Select(n => n.NodeID).ToHashSet(StringComparer.OrdinalIgnoreCase);
            var edgeIds = flowData.Edges.Select(e => e.EdgeID).ToHashSet(StringComparer.OrdinalIgnoreCase);

            var nodesToDelete = project.Nodes
                .Where(n => !nodeIds.Contains(n.NodeID))
                .ToList();
            _context.Nodes.RemoveRange(nodesToDelete);

            foreach (var nodeDto in flowData.Nodes)
            {
                var existingNode = project.Nodes.FirstOrDefault(n => n.NodeID == nodeDto.NodeID);
                if (existingNode != null)
                {
                    existingNode.NodeAdi = nodeDto.NodeAdi;
                    existingNode.Tip = nodeDto.Tip;
                    existingNode.X_Pozisyonu = nodeDto.X_Pozisyonu;
                    existingNode.Y_Pozisyonu = nodeDto.Y_Pozisyonu;
                    existingNode.ParentNodeId = nodeDto.ParentNodeId;
                    existingNode.DataJson = nodeDto.DataJson;
                }
                else
                {
                    var newNode = new Node
                    {
                        NodeID = nodeDto.NodeID,
                        ProjeID = projectId,
                        Tip = nodeDto.Tip,
                        NodeAdi = nodeDto.NodeAdi,
                        X_Pozisyonu = nodeDto.X_Pozisyonu,
                        Y_Pozisyonu = nodeDto.Y_Pozisyonu,
                        ParentNodeId = nodeDto.ParentNodeId,
                        DataJson = nodeDto.DataJson
                    };
                    _context.Nodes.Add(newNode);
                }
            }

            var edgesToDelete = project.Edges
                .Where(e => !edgeIds.Contains(e.EdgeID))
                .ToList();
            _context.Edges.RemoveRange(edgesToDelete);

            foreach (var edgeDto in flowData.Edges)
            {
                var existingEdge = project.Edges.FirstOrDefault(e => e.EdgeID == edgeDto.EdgeID);
                if (existingEdge != null)
                {
                    existingEdge.KaynakNodeID = edgeDto.KaynakNodeID;
                    existingEdge.HedefNodeID = edgeDto.HedefNodeID;
                    existingEdge.DataJson = edgeDto.DataJson;
                }
                else
                {
                    var newEdge = new Edge
                    {
                        EdgeID = edgeDto.EdgeID,
                        ProjeID = projectId,
                        KaynakNodeID = edgeDto.KaynakNodeID,
                        HedefNodeID = edgeDto.HedefNodeID,
                        DataJson = edgeDto.DataJson
                    };
                    _context.Edges.Add(newEdge);
                }
            }

            var username = GetCurrentUsername();
            project.SonDuzenlemeTarihi = DateTime.UtcNow;
            if (!string.IsNullOrEmpty(username))
            {
                project.SonDuzenleyenKullanici = username;
                if (string.IsNullOrEmpty(project.OlusturanKullanici))
                {
                    project.OlusturanKullanici = username;
                }
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "Akış başarıyla kaydedildi." });
        }
    }
}
