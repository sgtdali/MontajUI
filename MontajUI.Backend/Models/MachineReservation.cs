using System;
using System.ComponentModel.DataAnnotations;

namespace MontajUI.Backend.Models
{
    public class MachineReservation
    {
        public int MachineReservationId { get; set; }

        [Required]
        [MaxLength(120)]
        public string MachineName { get; set; } = string.Empty;

        [Required]
        [MaxLength(200)]
        public string ProjectName { get; set; } = string.Empty;

        [MaxLength(160)]
        public string? Location { get; set; }

        [Required]
        public DateTime StartDate { get; set; }

        [Required]
        public DateTime EndDate { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
    }
}
