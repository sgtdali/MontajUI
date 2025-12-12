using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;
using MontajUI.Backend.Services;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace MontajUI.Backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class EquipmentItemsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ICalibrationService _calibrationService;

        public EquipmentItemsController(ApplicationDbContext context, ICalibrationService calibrationService)
        {
            _context = context;
            _calibrationService = calibrationService;
        }

        [HttpPost("import-csv")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<IActionResult> ImportFromCsv(IFormFile file)
        {
            if (file == null || file.Length == 0)
            {
                return BadRequest("CSV dosyası boş olamaz.");
            }

            var content = await CsvEncodingHelper.ReadCsvContentAsync(file);
            using var reader = new StringReader(content);
            var header = reader.ReadLine();
            if (header == null)
            {
                return BadRequest("CSV dosyası veri içermiyor.");
            }

            var culture = CultureInfo.GetCultureInfo("tr-TR");
            var existingItems = await _context.EquipmentItems.ToDictionaryAsync(item => item.KalemNo);

            var inserted = 0;
            var updated = 0;
            var lineNumber = 1;
            var errors = new List<string>();

            string? line;
            while ((line = reader.ReadLine()) != null)
            {
                lineNumber++;
                if (string.IsNullOrWhiteSpace(line))
                {
                    continue;
                }

                var columns = line.Split(';').Select(c => c.Trim()).ToArray();
                if (columns.Length < 14)
                {
                    errors.Add($"Satır {lineNumber}: beklenen minimum 14 kolon, bulundu {columns.Length}.");
                    continue;
                }

                try
                {
                    var parsed = EquipmentImportHelpers.ParseEquipmentCsvRow(columns, culture);
                    if (existingItems.TryGetValue(parsed.KalemNo, out var existing))
                    {
                        EquipmentImportHelpers.ApplyCsvData(existing, parsed);
                        updated++;
                    }
                    else
                    {
                        parsed.Durum = "aktif";
                        await _context.EquipmentItems.AddAsync(parsed);
                        existingItems[parsed.KalemNo] = parsed;
                        inserted++;
                    }
                }
                catch (Exception ex)
                {
                    errors.Add($"Satır {lineNumber}: {ex.Message}");
                }
            }

            await _context.SaveChangesAsync();

            return Ok(new
            {
                inserted,
                updated,
                errors
            });
        }

        // GET: api/equipmentitems
        [HttpGet]
        public async Task<ActionResult<IEnumerable<EquipmentItem>>> GetEquipmentItems()
        {
            var items = await _context.EquipmentItems
                .OrderBy(item => item.KalemNo)
                .ToListAsync();

            foreach (var item in items)
            {
                item.CalibrationStatus = _calibrationService.GetCalibrationStatus(item);
            }

            return Ok(items);
        }

        // GET: api/equipmentitems/5
        [HttpGet("{id:int}")]
        public async Task<ActionResult<EquipmentItem>> GetEquipmentItem(int id)
        {
            var item = await _context.EquipmentItems.FindAsync(id);
            if (item == null)
            {
                return NotFound();
            }

            item.CalibrationStatus = _calibrationService.GetCalibrationStatus(item);

            return Ok(item);
        }

        // POST: api/equipmentitems
        [HttpPost]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<ActionResult<EquipmentItem>> CreateEquipmentItem(EquipmentItemRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            Supplier? supplier = null;
            if (request.SupplierId.HasValue)
            {
                supplier = await _context.Suppliers.FindAsync(request.SupplierId.Value);
                if (supplier == null)
                {
                    return BadRequest($"Tedarikçi bulunamadı: {request.SupplierId.Value}");
                }
            }

            var newItem = new EquipmentItem
            {
                KalemNo = request.KalemNo.Trim(),
                KalemTanim = request.KalemTanim.Trim(),
                OlcuAciklama = request.OlcuAciklama.Trim(),
                UreticiKodu = request.UreticiKodu?.Trim(),
                UreticiKodu2 = request.UreticiKodu2?.Trim(),
                Tedarikci = request.Tedarikci?.Trim() ?? supplier?.Name,
                SupplierId = request.SupplierId,
                AnaGrup = request.AnaGrup?.Trim(),
                AraGrup = request.AraGrup?.Trim(),
                AltGrup = request.AltGrup?.Trim(),
                Durum = request.Durum.Trim(),
                Lokasyon = request.Lokasyon?.Trim(),
                Stok = request.Stok,
                MinStock = request.MinStock,
                IsCalibrationRequired = request.IsCalibrationRequired,
                LastCalibrationDate = request.LastCalibrationDate,
                CalibrationIntervalDays = request.CalibrationIntervalDays,
                SonKullanimTarihi = request.SonKullanimTarihi,
                SayimTarihi = request.SayimTarihi,
                Fiyat = request.Fiyat
            };

            _context.EquipmentItems.Add(newItem);
            await _context.SaveChangesAsync();

            newItem.CalibrationStatus = _calibrationService.GetCalibrationStatus(newItem);

            return CreatedAtAction(nameof(GetEquipmentItem), new { id = newItem.EquipmentItemID }, newItem);
        }

        // PUT: api/equipmentitems/5
        [HttpPut("{id:int}")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<IActionResult> UpdateEquipmentItem(int id, EquipmentItemRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var existing = await _context.EquipmentItems.FindAsync(id);
            if (existing == null)
            {
                return NotFound();
            }

            Supplier? supplier = null;
            if (request.SupplierId.HasValue)
            {
                supplier = await _context.Suppliers.FindAsync(request.SupplierId.Value);
                if (supplier == null)
                {
                    return BadRequest($"Tedarikçi bulunamadı: {request.SupplierId.Value}");
                }
            }

            existing.KalemNo = request.KalemNo.Trim();
            existing.KalemTanim = request.KalemTanim.Trim();
            existing.OlcuAciklama = request.OlcuAciklama.Trim();
            existing.UreticiKodu = request.UreticiKodu?.Trim();
            existing.UreticiKodu2 = request.UreticiKodu2?.Trim();
            existing.Tedarikci = request.Tedarikci?.Trim() ?? supplier?.Name;
            existing.SupplierId = request.SupplierId;
            existing.AnaGrup = request.AnaGrup?.Trim();
            existing.AraGrup = request.AraGrup?.Trim();
            existing.AltGrup = request.AltGrup?.Trim();
            existing.Durum = request.Durum.Trim();
            existing.Lokasyon = request.Lokasyon?.Trim();
            existing.Stok = request.Stok;
            existing.MinStock = request.MinStock;
            existing.IsCalibrationRequired = request.IsCalibrationRequired;
            existing.LastCalibrationDate = request.LastCalibrationDate;
            existing.CalibrationIntervalDays = request.CalibrationIntervalDays;
            existing.SonKullanimTarihi = request.SonKullanimTarihi;
            existing.SayimTarihi = request.SayimTarihi;
            existing.Fiyat = request.Fiyat;

            await _context.SaveChangesAsync();

            return NoContent();
        }

        // DELETE: api/equipmentitems/5
        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin,ToolUser")]
        public async Task<IActionResult> DeleteEquipmentItem(int id)
        {
            var existing = await _context.EquipmentItems.FindAsync(id);
            if (existing == null)
            {
                return NotFound();
            }

            _context.EquipmentItems.Remove(existing);
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }

    public class EquipmentItemRequest
    {
        [System.ComponentModel.DataAnnotations.Required]
        [System.ComponentModel.DataAnnotations.MaxLength(50)]
        public string KalemNo { get; set; } = null!;

        [System.ComponentModel.DataAnnotations.Required]
        [System.ComponentModel.DataAnnotations.MaxLength(200)]
        public string KalemTanim { get; set; } = null!;

        [System.ComponentModel.DataAnnotations.Required]
        [System.ComponentModel.DataAnnotations.MaxLength(200)]
        public string OlcuAciklama { get; set; } = null!;

        [System.ComponentModel.DataAnnotations.MaxLength(100)]
        public string? UreticiKodu { get; set; }

        [System.ComponentModel.DataAnnotations.MaxLength(100)]
        public string? UreticiKodu2 { get; set; }

        [System.ComponentModel.DataAnnotations.MaxLength(100)]
        public string? Tedarikci { get; set; }

        public int? SupplierId { get; set; }

        [System.ComponentModel.DataAnnotations.MaxLength(100)]
        public string? AnaGrup { get; set; }

        [System.ComponentModel.DataAnnotations.MaxLength(100)]
        public string? AraGrup { get; set; }

        [System.ComponentModel.DataAnnotations.MaxLength(120)]
        public string? AltGrup { get; set; }

        [System.ComponentModel.DataAnnotations.Required]
        [System.ComponentModel.DataAnnotations.MaxLength(60)]
        public string Durum { get; set; } = "aktif";

        [System.ComponentModel.DataAnnotations.MaxLength(120)]
        public string? Lokasyon { get; set; }

        [System.ComponentModel.DataAnnotations.Range(0, int.MaxValue)]
        public int Stok { get; set; }

        [System.ComponentModel.DataAnnotations.Range(0, int.MaxValue)]
        public int? MinStock { get; set; }

        public bool IsCalibrationRequired { get; set; }

        public DateTime? LastCalibrationDate { get; set; }

        public int? CalibrationIntervalDays { get; set; }

        public DateTime? SonKullanimTarihi { get; set; }

        public DateTime? SayimTarihi { get; set; }

        public decimal? Fiyat { get; set; }

    }

    internal static class EquipmentImportHelpers
    {
        internal static EquipmentItem ParseEquipmentCsvRow(string[] columns, CultureInfo culture)
        {
            string GetValue(int index) => index >= 0 && index < columns.Length ? columns[index] : string.Empty;

            var baseIndex = columns.Length >= 14 ? 1 : 0;
            var kalemNoIndex = baseIndex + 1;
            var kalemTanimIndex = baseIndex + 2;
            var olcuAciklamaIndex = baseIndex + 3;
            var expectedMinColumns = baseIndex + 13;

            if (columns.Length < expectedMinColumns)
            {
                throw new InvalidOperationException($"Beklenen en az {expectedMinColumns} kolon, bulundu {columns.Length}.");
            }

            if (string.IsNullOrWhiteSpace(GetValue(kalemNoIndex)))
            {
                throw new InvalidOperationException("Kalem No bo? b?rak?lamaz.");
            }

            if (string.IsNullOrWhiteSpace(GetValue(kalemTanimIndex)))
            {
                throw new InvalidOperationException("Kalem Tan?m? bo? b?rak?lamaz.");
            }

            var item = new EquipmentItem
            {
                UreticiKodu = NullIfEmpty(GetValue(baseIndex + 0)),
                KalemNo = GetValue(kalemNoIndex),
                KalemTanim = GetValue(kalemTanimIndex),
                OlcuAciklama = string.IsNullOrWhiteSpace(GetValue(olcuAciklamaIndex)) ? "-" : GetValue(olcuAciklamaIndex),
                UreticiKodu2 = NullIfEmpty(GetValue(baseIndex + 4)),
                Tedarikci = NullIfEmpty(GetValue(baseIndex + 5)),
                Fiyat = ParseDecimal(GetValue(baseIndex + 6), culture),
                AnaGrup = NullIfEmpty(GetValue(baseIndex + 7)),
                AraGrup = NullIfEmpty(GetValue(baseIndex + 8)),
                AltGrup = NullIfEmpty(GetValue(baseIndex + 9)),
                Lokasyon = NullIfEmpty(GetValue(baseIndex + 10)),
                SayimTarihi = ParseDate(GetValue(baseIndex + 11), culture),
                Stok = ParseInt(GetValue(baseIndex + 12)),
            };

            return item;
        }

        internal static void ApplyCsvData(EquipmentItem target, EquipmentItem source)
        {
            target.UreticiKodu = source.UreticiKodu;
            target.KalemNo = source.KalemNo;
            target.KalemTanim = source.KalemTanim;
            target.OlcuAciklama = source.OlcuAciklama;
            target.UreticiKodu2 = source.UreticiKodu2;
            target.Tedarikci = source.Tedarikci;
            target.AnaGrup = source.AnaGrup;
            target.AraGrup = source.AraGrup;
            target.AltGrup = source.AltGrup;
            target.Lokasyon = source.Lokasyon;
            target.SayimTarihi = source.SayimTarihi;
            target.Stok = source.Stok;
            target.Fiyat = source.Fiyat;
        }

        
        private static int ParseInt(string value)
        {
            if (int.TryParse(value, out var result))
            {
                return result;
            }
            return 0;
        }

        private static decimal? ParseDecimal(string value, CultureInfo culture)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                return null;
            }

            if (decimal.TryParse(value, NumberStyles.Any, culture, out var result))
            {
                return result;
            }

            if (decimal.TryParse(value, NumberStyles.Any, CultureInfo.InvariantCulture, out result))
            {
                return result;
            }

            return null;
        }

        private static DateTime? ParseDate(string value, CultureInfo culture)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                return null;
            }

            var formats = new[]
            {
                "d.M.yyyy",
                "dd.MM.yyyy",
                "d.MM.yyyy",
                "dd.M.yyyy",
                "yyyy-MM-dd"
            };

            if (DateTime.TryParseExact(value, formats, culture, DateTimeStyles.None, out var date))
            {
                return date;
            }

            if (DateTime.TryParse(value, culture, DateTimeStyles.None, out date))
            {
                return date;
            }

            return null;
        }

        private static string? NullIfEmpty(string value) => string.IsNullOrWhiteSpace(value) ? null : value;
    }

    internal static class CsvEncodingHelper
    {
        private static readonly Encoding Utf8Encoding = new UTF8Encoding(false, true);

        internal static async Task<string> ReadCsvContentAsync(IFormFile file)
        {
            Encoding.RegisterProvider(CodePagesEncodingProvider.Instance);
            var turkishEncoding = Encoding.GetEncoding("windows-1254");

            await using var memory = new MemoryStream();
            await file.CopyToAsync(memory);

            string ReadWithEncoding(Encoding encoding)
            {
                memory.Position = 0;
                using var reader = new StreamReader(memory, encoding, detectEncodingFromByteOrderMarks: true, leaveOpen: true);
                return reader.ReadToEnd();
            }

            string content;
            try
            {
                content = ReadWithEncoding(Utf8Encoding);
                if (content.Contains('�'))
                {
                    content = ReadWithEncoding(turkishEncoding);
                }
            }
            catch (DecoderFallbackException)
            {
                content = ReadWithEncoding(turkishEncoding);
            }

            return content;
        }
    }
}


