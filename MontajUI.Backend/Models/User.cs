using System.ComponentModel.DataAnnotations;

namespace MontajUI.Backend.Models
{
    public class User
    {
        [Key]
        public int UserID { get; set; }
        
        [Required]
        [StringLength(50)]
        public string KullaniciAdi { get; set; }
        
        [Required]
        public string SifreHash { get; set; } // Hashed password
        
        [StringLength(20)]
        public string Rol { get; set; } // e.g., "Admin", "User"
    }
}

