using System.ComponentModel.DataAnnotations;

namespace MontajUI.Backend.Models
{
    public class EquipmentItem
    {
        [Key]
        public int EquipmentItemID { get; set; }

        [Required]
        public int SiraNo { get; set; }

        [Required]
        [MaxLength(50)]
        public string KalemNo { get; set; } = null!;

        [Required]
        [MaxLength(200)]
        public string KalemTanim { get; set; } = null!;

        [Required]
        [MaxLength(200)]
        public string OlcuAciklama { get; set; } = null!;
    }
}
