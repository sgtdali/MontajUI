using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace MontajUI.Backend.Models.Planning
{
    public class PlanProject
    {
        public int Id { get; set; }

        [Required]
        [MaxLength(50)]
        public string Code { get; set; } = null!;

        [Required]
        [MaxLength(200)]
        public string Name { get; set; } = null!;

        public DateTime StartDate { get; set; } = DateTime.UtcNow.Date;

        public bool IsActive { get; set; } = true;

        public ICollection<PlanTask> Tasks { get; set; } = new List<PlanTask>();

        public ICollection<PlanTaskLink> Links { get; set; } = new List<PlanTaskLink>();
    }
}
