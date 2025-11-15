using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;

namespace MontajUI.Backend.Services
{
    public class StockService : IStockService
    {
        private readonly ApplicationDbContext _context;

        public StockService(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task ApplyWarehouseStockDeltaAsync(int equipmentItemId, int deltaQuantity, int? locationId = null, CancellationToken cancellationToken = default)
        {
            var item = await _context.EquipmentItems
                .Include(i => i.LocationStocks)
                .FirstOrDefaultAsync(i => i.EquipmentItemID == equipmentItemId, cancellationToken);

            if (item == null)
            {
                throw new InvalidOperationException($"Equipment item {equipmentItemId} not found.");
            }

            var resolvedLocationId = locationId ?? await GetDefaultLocationIdAsync(cancellationToken);

            var locationStock = item.LocationStocks.FirstOrDefault(ls => ls.LocationId == resolvedLocationId);
            if (locationStock == null)
            {
                locationStock = new ItemLocationStock
                {
                    EquipmentItemId = item.EquipmentItemID,
                    LocationId = resolvedLocationId,
                    QuantityOnHand = 0,
                };
                item.LocationStocks.Add(locationStock);
            }

            var newQuantity = locationStock.QuantityOnHand + deltaQuantity;
            if (newQuantity < 0)
            {
                throw new InvalidOperationException("Location stock cannot be negative.");
            }
            locationStock.QuantityOnHand = newQuantity;

            item.Stok = item.LocationStocks.Sum(ls => ls.QuantityOnHand);
        }

        private async Task<int> GetDefaultLocationIdAsync(CancellationToken cancellationToken)
        {
            var defaultLocation = await _context.Locations
                .OrderBy(l => l.LocationId)
                .FirstOrDefaultAsync(l => l.IsActive, cancellationToken);

            if (defaultLocation == null)
            {
                throw new InvalidOperationException("No active locations found.");
            }
            return defaultLocation.LocationId;
        }
    }
}
