using System;
using System.IO;
using System.Linq;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace MontajUI.Backend.Controllers
{
    [Authorize(Roles = "Admin,User")]
    [Route("api/[controller]")]
    [ApiController]
    public class MediaController : ControllerBase
    {
        private static readonly string[] AllowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".gif", ".webp" };
        private readonly IWebHostEnvironment _environment;

        public MediaController(IWebHostEnvironment environment)
        {
            _environment = environment;
        }

        [HttpPost("node-image")]
        [RequestSizeLimit(5 * 1024 * 1024)]
        public async Task<IActionResult> UploadNodeImage([FromForm] NodeImageUploadRequest request)
        {
            var file = request.File;
            if (file is null || file.Length == 0)
            {
                return BadRequest("Yuklenecek dosya bulunamadi.");
            }

            var extension = Path.GetExtension(file.FileName);
            if (string.IsNullOrWhiteSpace(extension) ||
                !AllowedExtensions.Contains(extension, StringComparer.OrdinalIgnoreCase))
            {
                return BadRequest("Desteklenmeyen dosya formati.");
            }

            var uploadsRoot = _environment.WebRootPath ??
                              Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");
            var nodeUploadsFolder = Path.Combine(uploadsRoot, "uploads", "nodes");
            Directory.CreateDirectory(nodeUploadsFolder);

            var fileName = $"{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
            var filePath = Path.Combine(nodeUploadsFolder, fileName);

            await using (var stream = System.IO.File.Create(filePath))
            {
                await file.CopyToAsync(stream);
            }

            var relativePath = $"/uploads/nodes/{fileName}";
            var baseUrl = $"{Request.Scheme}://{Request.Host}";
            var url = $"{baseUrl}{relativePath}";

            return Ok(new
            {
                url,
                relativePath
            });
        }

        public class NodeImageUploadRequest
        {
            public IFormFile File { get; set; } = default!;
        }
    }
}
