using System.Threading;
using System.Threading.Tasks;

namespace MontajUI.Backend.Services
{
    public interface IStockService
    {
        Task ApplyWarehouseStockDeltaAsync(int equipmentItemId, int deltaQuantity, int? locationId = null, CancellationToken cancellationToken = default);
    }
}
