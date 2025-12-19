using System;
using System.ComponentModel.DataAnnotations;

namespace MontajUI.Desktop.Models
{
    public class Instruction
    {
        [Key]
        public int InstructionID { get; set; }

        [Required]
        [MaxLength(50)]
        public string TalimatNo { get; set; } = null!;

        [Required]
        [MaxLength(200)]
        public string TalimatAdi { get; set; } = null!;

        [Required]
        public DateTime OlusturmaTarihi { get; set; } = DateTime.UtcNow;

        [MaxLength(100)]
        public string? Olusturan { get; set; }
    }
}

