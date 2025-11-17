import { useCallback, useEffect, useMemo, useState } from 'react';
import apiClient from '../../apiConfig';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '../ui/table';

type LocationOption = {
  locationId: number;
  name: string;
  code?: string | null;
};

type ItemStockSnapshot = {
  itemId: number;
  itemName: string;
  itemCode?: string | null;
  totalOnHand: number;
  totalAssigned: number;
  totalInSystem: number;
  minStock?: number | null;
  isBelowMinStock: boolean;
};

type StockOverviewSummary = {
  totalItems: number;
  totalQuantityOnHand: number;
  totalQuantityAssigned: number;
  totalCriticalItems: number;
};

type CriticalStockReport = {
  summary: StockOverviewSummary;
  items: ItemStockSnapshot[];
};

interface Props {
  initialLocationId?: string;
}

const EquipmentCriticalStock = ({ initialLocationId = 'all' }: Props) => {
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState<string>(initialLocationId);
  const [search, setSearch] = useState('');
  const [data, setData] = useState<CriticalStockReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLocations = useCallback(async () => {
    try {
      const response = await apiClient.get<LocationOption[]>('/api/inventory/locations');
      setLocations(response.data);
    } catch (err) {
      console.error('Locations could not be loaded', err);
    }
  }, []);

  const fetchCriticalStock = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await apiClient.get<CriticalStockReport>('/api/inventory/reports/critical-stock', {
        params: {
          locationId: selectedLocationId === 'all' ? undefined : Number(selectedLocationId),
          search: search.trim() || undefined,
        },
      });
      setData(response.data);
    } catch (err) {
      console.error('Critical stock report failed', err);
      setError('Kritik stok listesi yüklenemedi.');
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }, [search, selectedLocationId]);

  useEffect(() => {
    void fetchLocations();
  }, [fetchLocations]);

  useEffect(() => {
    void fetchCriticalStock();
  }, [fetchCriticalStock]);

  useEffect(() => {
    setSelectedLocationId(initialLocationId);
  }, [initialLocationId]);

  const locationOptions = useMemo(
    () => [
      { label: 'Tüm Depolar', value: 'all' },
      ...locations.map((loc) => ({
        label: loc.code ? `${loc.name} (${loc.code})` : loc.name,
        value: String(loc.locationId),
      })),
    ],
    [locations],
  );

  const computeMissingQuantity = (item: ItemStockSnapshot) => {
    if (!item.minStock || item.minStock <= 0) {
      return 0;
    }
    return Math.max(0, item.minStock - item.totalOnHand);
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Kritik Stoklar</h2>
          <p className="text-sm text-slate-600">
            Minimum stok değerinin altındaki tüm malzemeleri görüntüleyin.
          </p>
        </div>
        <Button onClick={() => void fetchCriticalStock()} disabled={isLoading}>
          Yenile
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtreler</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1">
            <Label>Lokasyon</Label>
            <Select
              value={selectedLocationId}
              onValueChange={(value) => setSelectedLocationId(value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Lokasyon seçin" />
              </SelectTrigger>
              <SelectContent>
                {locationOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="critical-search">Malzeme ara</Label>
            <Input
              id="critical-search"
              placeholder="Malzeme adı/kodu"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {data && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-slate-500">Kritik Malzeme Sayısı</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">
                {data.summary.totalCriticalItems.toLocaleString('tr-TR')}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-slate-500">Depodaki Toplam Adet</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">
                {data.summary.totalQuantityOnHand.toLocaleString('tr-TR')}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-slate-500">Zimmetteki Toplam Adet</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">
                {data.summary.totalQuantityAssigned.toLocaleString('tr-TR')}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="min-h-[300px]">
        <CardHeader>
          <CardTitle>Kritik Stok Listesi</CardTitle>
        </CardHeader>
        <CardContent className="inventory-scroll max-h-[65vh] overflow-auto px-0">
          <Table>
            <TableHeader className="sticky top-0 bg-white">
              <TableRow>
                <TableHead className="pl-6">Malzeme</TableHead>
                <TableHead>Depoda</TableHead>
                <TableHead>Zimmette</TableHead>
                <TableHead>Min. Stok</TableHead>
                <TableHead>Eksik Miktar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-slate-500">
                    Veriler yükleniyor...
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && error && (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-destructive">
                    {error}
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && !error && data && data.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-slate-500">
                    Seçilen kriterlere uygun kritik stok yok.
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                !error &&
                data &&
                data.items.map((item) => (
                  <TableRow key={item.itemId} className="bg-rose-50/60">
                    <TableCell className="pl-6">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-900">{item.itemName}</span>
                        <span className="text-xs text-slate-500">{item.itemCode ?? '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-semibold text-slate-900">
                      {item.totalOnHand.toLocaleString('tr-TR')}
                    </TableCell>
                    <TableCell>{item.totalAssigned.toLocaleString('tr-TR')}</TableCell>
                    <TableCell>{item.minStock ?? '—'}</TableCell>
                    <TableCell className="font-semibold text-red-700">
                      {computeMissingQuantity(item).toLocaleString('tr-TR')}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default EquipmentCriticalStock;
