using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using MontajUI.Backend.Models.Planning;

namespace MontajUI.Backend.Services
{
    public interface IPlanningScheduler
    {
        Task<IReadOnlyCollection<PlanTask>> RecalculateScheduleForProjectAsync(int projectId, CancellationToken cancellationToken = default);
    }

    public class PlanningScheduleException : Exception
    {
        public PlanningScheduleException(string message)
            : base(message)
        {
        }
    }
}
