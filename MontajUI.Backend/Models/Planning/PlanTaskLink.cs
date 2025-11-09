using System.ComponentModel.DataAnnotations;

namespace MontajUI.Backend.Models.Planning
{
    public class PlanTaskLink
    {
        public int Id { get; set; }

        [Required]
        public int ProjectId { get; set; }

        public PlanProject Project { get; set; } = null!;

        [Required]
        public int PredecessorTaskId { get; set; }

        public PlanTask PredecessorTask { get; set; } = null!;

        [Required]
        public int SuccessorTaskId { get; set; }

        public PlanTask SuccessorTask { get; set; } = null!;

        [Required]
        [MaxLength(5)]
        public string LinkType { get; set; } = "FS";
    }
}
