using System.ComponentModel.DataAnnotations;
using MontajUI.Backend.Models;

namespace MontajUI.Backend.Models.Planning
{
    public class PlanTaskAssignment
    {
        public int Id { get; set; }

        [Required]
        public int TaskId { get; set; }

        public PlanTask Task { get; set; } = null!;

        [Required]
        public int PersonnelId { get; set; }

        public Personnel Personnel { get; set; } = null!;

        [MaxLength(100)]
        public string? Role { get; set; }

        [Range(0, 1000)]
        public decimal? WorkHours { get; set; }
    }
}
