using System.IO;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace MontajUI.Backend.Controllers
{
    [AllowAnonymous]
    [Route("api/[controller]")]
    [ApiController]
    public class EquipmentImagesController : ControllerBase
    {
        // ŞİMDİLİK: Kendi masaüstündeki klasör
        private const string ImageRoot = @"\\sunucu\Data\REPKON_ORTAK\Ortak\Takımhane\Prod\Takımhane Resimler";

        private static readonly string[] AllowedExtensions = new[] { ".png", ".jpg", ".jpeg" };

        [HttpGet("{sku}")]
        public IActionResult Get(string sku)
        {
            if (string.IsNullOrWhiteSpace(sku))
            {
                return BadRequest("SKU boş olamaz");
            }

            sku = sku.Trim();

            foreach (var ext in AllowedExtensions)
            {
                var path = Path.Combine(ImageRoot, $"{sku}{ext}");
                if (System.IO.File.Exists(path))
                {
                    var contentType = ext switch
                    {
                        ".png" => "image/png",
                        ".jpg" or ".jpeg" => "image/jpeg",
                        _ => "application/octet-stream"
                    };

                    // Dosyayı direkt stream et
                    return PhysicalFile(path, contentType);
                }
            }

            return NotFound("Resim bulunamadı");
        }
    }
}
