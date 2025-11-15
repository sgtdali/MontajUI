using MontajUI.Backend.Models;

namespace MontajUI.Backend.Services
{
    public interface ICalibrationService
    {
        CalibrationStatus GetCalibrationStatus(EquipmentItem item, DateTime? referenceDate = null);
    }
}

