using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;

namespace MontajUI.Backend.Services
{
    public class StockOverviewService : IStockOverviewService
    {
        private readonly ApplicationDbContext _context;

        public StockOverviewService(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<StockOverviewResultDto> GetStockOverviewAsync(int? locationId = null, CancellationToken cancellationToken = default)
        {
            var itemData = await _context.EquipmentItems
                .AsNoTracking()
                .Include(i => i.LocationStocks)
                    .ThenInclude(ls => ls.Location)
                .Select(i => new
                {
                    i.EquipmentItemID,
                    i.KalemTanim,
                    i.KalemNo,
                    i.AssignedQuantity,
                    i.MinStock,
                    Locations = i.LocationStocks.Select(ls => new
                    {
                        ls.LocationId,
                        ls.QuantityOnHand,
                        LocationName = ls.Location.Name,
                        LocationCode = ls.Location.Code,
                    }).ToList(),
                })
                .ToListAsync(cancellationToken);

            var result = new StockOverviewResultDto();

            foreach (var item in itemData)
            {
                var relevantLocations = locationId.HasValue
                    ? item.Locations.Where(ls => ls.LocationId == locationId.Value).ToList()
                    : item.Locations;

                var totalOnHand = relevantLocations.Sum(ls => ls.QuantityOnHand);
                var totalAssigned = item.AssignedQuantity;
                var snapshot = new ItemStockSnapshotDto
                {
                    ItemId = item.EquipmentItemID,
                    ItemName = item.KalemTanim,
                    ItemCode = item.KalemNo,
                    TotalOnHand = totalOnHand,
                    TotalAssigned = totalAssigned,
                    TotalInSystem = totalOnHand + totalAssigned,
                    MinStock = item.MinStock,
                    IsBelowMinStock = item.MinStock.HasValue
                        && item.MinStock.Value > 0
                        && totalOnHand < item.MinStock.Value,
                    Locations = relevantLocations
                        .Select(ls => new ItemLocationStockSnapshotDto
                        {
                            LocationId = ls.LocationId,
                            LocationName = ls.LocationName,
                            LocationCode = ls.LocationCode,
                            QuantityOnHand = ls.QuantityOnHand,
                        })
                        .ToList(),
                };

                result.Items.Add(snapshot);
            }

            result.Summary = new StockOverviewSummaryDto
            {
                TotalItems = result.Items.Count,
                TotalQuantityOnHand = result.Items.Sum(i => i.TotalOnHand),
                TotalQuantityAssigned = result.Items.Sum(i => i.TotalAssigned),
                TotalCriticalItems = result.Items.Count(i => i.IsBelowMinStock),
            };

            return result;
        }
    }
}
