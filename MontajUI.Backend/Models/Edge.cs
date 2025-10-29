using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MontajUI.Backend.Models
{
    public class Edge
    {
        [Key]
        [StringLength(100)]
        public string EdgeID { get; set; } // React Flow ID (string)

        [Required]
        public int ProjeID { get; set; }
        
        [Required]
        [StringLength(50)]
        public string KaynakNodeID { get; set; } // Source node ID
        
        [Required]
        [StringLength(50)]
        public string HedefNodeID { get; set; } // Target node ID

        // Navigation property
        [ForeignKey("ProjeID")]
        public virtual Project Project { get; set; }
    }
}

