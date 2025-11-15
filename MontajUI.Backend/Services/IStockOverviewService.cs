using System.Threading;
using System.Threading.Tasks;
using MontajUI.Backend.Models;

namespace MontajUI.Backend.Services
{
    public interface IStockOverviewService
    {
        Task<StockOverviewResultDto> GetStockOverviewAsync(int? locationId = null, CancellationToken cancellationToken = default);
    }
}
