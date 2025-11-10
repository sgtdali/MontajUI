using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace MontajUI.Backend.Models.Planning
{
    public class PlanTask
    {
        public int Id { get; set; }

        [Required]
        public int ProjectId { get; set; }

        public PlanProject Project { get; set; } = null!;

        public int? ParentTaskId { get; set; }

        public PlanTask? ParentTask { get; set; }

        public ICollection<PlanTask> ChildTasks { get; set; } = new List<PlanTask>();

        [Required]
        [MaxLength(250)]
        public string Name { get; set; } = null!;

        [MaxLength(50)]
        public string? WbsCode { get; set; }

        [Range(1, 3650)]
        public int DurationDays { get; set; } = 1;

        public DateTime? PlannedStart { get; set; }

        public DateTime? PlannedFinish { get; set; }

        public DateTime? ActualStart { get; set; }

        public DateTime? ActualFinish { get; set; }

        [Range(0, 100)]
        public int PercentComplete { get; set; }

        public bool IsSummary { get; set; }

        public int SortOrder { get; set; }

        public bool IsCritical { get; set; }

        public ICollection<PlanTaskAssignment> Assignments { get; set; } = new List<PlanTaskAssignment>();

        public ICollection<PlanTaskLink> PredecessorLinks { get; set; } = new List<PlanTaskLink>();

        public ICollection<PlanTaskLink> SuccessorLinks { get; set; } = new List<PlanTaskLink>();
    }
}
