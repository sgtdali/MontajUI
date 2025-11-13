using System;
using System.ComponentModel.DataAnnotations;

namespace MontajUI.Backend.Models
{
    public class EquipmentStockMovement
    {
        [Key]
        public int EquipmentStockMovementID { get; set; }

        [Required]
        public int EquipmentItemID { get; set; }

        [Required]
        [MaxLength(20)]
        public string MovementType { get; set; } = string.Empty;

        [Required]
        public int Quantity { get; set; }

        [Required]
        [MaxLength(500)]
        public string Reason { get; set; } = string.Empty;

        [Required]
        [MaxLength(150)]
        public string UserName { get; set; } = string.Empty;

        [Required]
        public DateTime Timestamp { get; set; }

        public EquipmentItem? EquipmentItem { get; set; }
    }
}
