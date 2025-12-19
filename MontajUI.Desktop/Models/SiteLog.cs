using System;
using System.ComponentModel.DataAnnotations;

namespace MontajUI.Desktop.Models
{
    public class SiteLog
    {
        public int SiteLogId { get; set; }

        [Required]
        public DateTime Date { get; set; }

        [Required]
        [MaxLength(200)]
        public string ProjectName { get; set; } = string.Empty;

        [MaxLength(160)]
        public string? Location { get; set; }

        [MaxLength(120)]
        public string? SiteManager { get; set; }

        [MaxLength(800)]
        public string Summary { get; set; } = string.Empty;

        public bool HasCriticalIssues { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}

