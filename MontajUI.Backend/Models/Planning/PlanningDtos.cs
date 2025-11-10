using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;

namespace MontajUI.Backend.Models.Planning
{
    public record PlanningProjectDto(int Id, string Code, string Name, DateTime StartDate, bool IsActive);

    public record PlanningTaskLinkDto(int Id, int ProjectId, int PredecessorTaskId, int SuccessorTaskId, string LinkType);

    public record PlanningTaskAssignmentDto(int Id, int TaskId, int PersonnelId, string PersonnelName, string? Role, decimal? WorkHours);

    public class PlanningTaskDto
    {
        public int Id { get; init; }
        public int ProjectId { get; init; }
        public int? ParentTaskId { get; init; }
        public string Name { get; init; } = null!;
        public string? WbsCode { get; init; }
        public int DurationDays { get; init; }
        public DateTime? PlannedStart { get; init; }
        public DateTime? PlannedFinish { get; init; }
        public DateTime? ActualStart { get; init; }
        public DateTime? ActualFinish { get; init; }
        public int PercentComplete { get; init; }
        public bool IsSummary { get; init; }
        public int SortOrder { get; init; }
        public bool IsCritical { get; init; }
        public IReadOnlyCollection<PlanningTaskAssignmentDto> Assignments { get; init; } = Array.Empty<PlanningTaskAssignmentDto>();
    }

    public class CreatePlanProjectRequest
    {
        [Required]
        [MaxLength(50)]
        public string Code { get; set; } = null!;

        [Required]
        [MaxLength(200)]
        public string Name { get; set; } = null!;

        [Required]
        public DateTime StartDate { get; set; }

        public bool IsActive { get; set; } = true;
    }

    public class UpdatePlanProjectRequest
    {
        [Required]
        [MaxLength(200)]
        public string Name { get; set; } = null!;

        [Required]
        public DateTime StartDate { get; set; }

        public bool IsActive { get; set; }
    }

    public class CreatePlanTaskRequest
    {
        public int? ParentTaskId { get; set; }

        [Required]
        [MaxLength(250)]
        public string Name { get; set; } = null!;

        [MaxLength(50)]
        public string? WbsCode { get; set; }

        [Range(1, 3650)]
        public int DurationDays { get; set; } = 1;

        public bool IsSummary { get; set; }

        public int SortOrder { get; set; }
    }

    public class UpdatePlanTaskRequest
    {
        public int? ParentTaskId { get; set; }

        [Required]
        [MaxLength(250)]
        public string Name { get; set; } = null!;

        [MaxLength(50)]
        public string? WbsCode { get; set; }

        [Range(1, 3650)]
        public int DurationDays { get; set; } = 1;

        public DateTime? ActualStart { get; set; }

        public DateTime? ActualFinish { get; set; }

        [Range(0, 100)]
        public int PercentComplete { get; set; }

        public bool IsSummary { get; set; }

        public int SortOrder { get; set; }
    }

    public class CreatePlanTaskLinkRequest
    {
        [Required]
        public int ProjectId { get; set; }

        [Required]
        public int PredecessorTaskId { get; set; }

        [Required]
        public int SuccessorTaskId { get; set; }

        [Required]
        [MaxLength(5)]
        public string LinkType { get; set; } = "FS";
    }

    public class CreatePlanTaskAssignmentRequest
    {
        [Required]
        public int PersonnelId { get; set; }

        [MaxLength(100)]
        public string? Role { get; set; }

        [Range(0, 1000)]
        public decimal? WorkHours { get; set; }
    }

    public static class PlanningDtoMapper
    {
        public static PlanningProjectDto ToDto(this PlanProject entity) =>
            new(entity.Id, entity.Code, entity.Name, entity.StartDate, entity.IsActive);

        public static PlanningTaskDto ToDto(this PlanTask entity) =>
            new()
            {
                Id = entity.Id,
                ProjectId = entity.ProjectId,
                ParentTaskId = entity.ParentTaskId,
                Name = entity.Name,
                WbsCode = entity.WbsCode,
                DurationDays = entity.DurationDays,
                PlannedStart = entity.PlannedStart,
                PlannedFinish = entity.PlannedFinish,
                ActualStart = entity.ActualStart,
                ActualFinish = entity.ActualFinish,
                PercentComplete = entity.PercentComplete,
                IsSummary = entity.IsSummary,
                SortOrder = entity.SortOrder,
                IsCritical = entity.IsCritical,
                Assignments = entity.Assignments?
                    .Select(a => a.ToDto())
                    .OrderBy(a => a.PersonnelName)
                    .ToArray()
                    ?? Array.Empty<PlanningTaskAssignmentDto>()
            };

        public static PlanningTaskLinkDto ToDto(this PlanTaskLink entity) =>
            new(entity.Id, entity.ProjectId, entity.PredecessorTaskId, entity.SuccessorTaskId, entity.LinkType);

        public static PlanningTaskAssignmentDto ToDto(this PlanTaskAssignment entity) =>
            new(
                entity.Id,
                entity.TaskId,
                entity.PersonnelId,
                entity.Personnel?.FullName ?? string.Empty,
                entity.Role,
                entity.WorkHours);
    }
}
