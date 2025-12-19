using System;
using System.ComponentModel.DataAnnotations;

namespace MontajUI.Desktop.Models
{
    public class Issue
    {
        public int IssueId { get; set; }

        [Required]
        [MaxLength(200)]
        public string ProjectName { get; set; } = string.Empty;

        [MaxLength(120)]
        public string Category { get; set; } = string.Empty;

        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        [MaxLength(2000)]
        public string Description { get; set; } = string.Empty;

        [MaxLength(120)]
        public string Responsible { get; set; } = string.Empty;

        [Required]
        public IssueStatus Status { get; set; } = IssueStatus.Open;

        public DateTime DueDate { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? UpdatedAt { get; set; }
    }
}

