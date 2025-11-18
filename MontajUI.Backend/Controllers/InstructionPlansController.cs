using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using System.IO;
using System.Text;
using System.Threading.Tasks;

namespace MontajUI.Backend.Controllers
{
[Authorize]
[Route("api/instruction-plans")]
    [ApiController]
    public class InstructionPlansController : ControllerBase
    {
        private readonly string? _templatePath;

        public InstructionPlansController(IWebHostEnvironment environment)
        {
            var baseDir = environment.ContentRootPath;
            var solutionRoot = Directory.GetParent(baseDir)?.FullName ?? baseDir;
            var candidate = Path.Combine(solutionRoot, "5.xml");
            if (!System.IO.File.Exists(candidate))
            {
                candidate = Path.Combine(baseDir, "5.xml");
            }

            _templatePath = System.IO.File.Exists(candidate) ? Path.GetFullPath(candidate) : null;
        }

        [HttpGet("xml")]
        public async Task<IActionResult> GetInstructionPlanXml([FromQuery] string projectCode, [FromQuery] string? montajKismi, [FromQuery] string? makineBilgisi)
        {
            if (string.IsNullOrWhiteSpace(projectCode))
            {
                return BadRequest("Project code is required.");
            }

            if (string.IsNullOrWhiteSpace(_templatePath) || !System.IO.File.Exists(_templatePath))
            {
                return NotFound("Instruction plan template is missing.");
            }

            var content = await System.IO.File.ReadAllTextAsync(_templatePath, Encoding.UTF8);
            var replaced = content.Replace("Slider ve Koç", projectCode.Trim());

            var fileName = $"instruction-plan-{projectCode.Trim().Replace(' ', '-')}.xml";
            var bytes = Encoding.UTF8.GetBytes(replaced);

            return File(bytes, "application/xml", fileName);
        }
    }
}
