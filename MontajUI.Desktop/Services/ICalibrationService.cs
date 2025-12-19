using MontajUI.Desktop.Models;

namespace MontajUI.Desktop.Services;

public interface ICalibrationService
{
    CalibrationStatus GetCalibrationStatus(EquipmentItem item, DateTime? referenceDate = null);
}
