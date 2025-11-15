import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, RefreshCcw } from 'lucide-react';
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
import { Badge } from '../ui/badge';

type LocationOption = {
  locationId: number;
  name: string;
  code?: string | null;
};

type ItemLocationStockSnapshot = {
  locationId: number;
  locationName: string;
  locationCode?: string | null;
  quantityOnHand: number;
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
  locations?: ItemLocationStockSnapshot[];
};

type StockOverviewSummary = {
  totalItems: number;
  totalQuantityOnHand: number;
  totalQuantityAssigned: number;
  totalCriticalItems: number;
};

type StockOverviewResult = {
  summary: StockOverviewSummary;
  items: ItemStockSnapshot[];
};

interface Props {
  onShowCriticalStock?: (locationId: string) => void;
}

const EquipmentStockOverview = ({ onShowCriticalStock }: Props) => {
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [data, setData] = useState<StockOverviewResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({});

  const fetchLocations = useCallback(async () => {
    try {
      const response = await apiClient.get<LocationOption[]>('/api/inventory/locations');
      setLocations(response.data);
    } catch (err) {
      console.error('Locations could not be loaded', err);
      setLocations([]);
    }
  }, []);

  const fetchOverview = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await apiClient.get<StockOverviewResult>('/api/reports/stock-overview', {
        params: {
          locationId: selectedLocationId === 'all' ? undefined : Number(selectedLocationId),
          search: search.trim() || undefined,
        },
      });
      setData(response.data);
    } catch (err) {
      console.error('Stock overview failed', err);
      setError('Stok durumu getirilemedi.');
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }, [search, selectedLocationId]);

  useEffect(() => {
    void fetchLocations();
  }, [fetchLocations]);

  useEffect(() => {
    void fetchOverview();
  }, [fetchOverview]);

  const handleExportCsv = () => {
    if (!data || data.items.length === 0) {
      return;
    }
    const header = [
      'ItemId',
      'Malzeme',
      'Malzeme Kodu',
      'Depoda',
      'Zimmette',
      'Toplam',
      'Min Stok',
      'Kritik',
    ];
    const rows = data.items.map((item) => [
      item.itemId,
      item.itemName,
      item.itemCode ?? '',
      item.totalOnHand,
      item.totalAssigned,
      item.totalInSystem,
      item.minStock ?? '',
      item.isBelowMinStock ? 'Evet' : 'Hayır',
    ]);
    const content = [header, ...rows]
      .map((line) => line.join(';'))
      .join('\n');

    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `stok_genel_bakis_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const toggleRow = (itemId: number) => {
    setExpandedRows((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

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

  return (
    <div className="p-8 space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Stok Genel Bakış</h2>
          <p className="text-sm text-slate-600">
            Depolardaki güncel stok ve kritik seviyeleri tek ekrandan takip edin.
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={handleExportCsv} disabled={!data || data.items.length === 0}>
            <Download className="mr-2 size-4" />
            CSV Aktar
          </Button>
          <Button variant="ghost" onClick={() => void fetchOverview()} disabled={isLoading}>
            <RefreshCcw className="mr-2 size-4" />
            Yenile
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtreler</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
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
              <Label htmlFor="search">Malzeme ara</Label>
              <Input
                id="search"
                placeholder="Malzeme adı veya kodu"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {data && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Toplam Malzeme</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">
                {data.summary.totalItems.toLocaleString('tr-TR')}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Depodaki Adet</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">
                {data.summary.totalQuantityOnHand.toLocaleString('tr-TR')}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Zimmetteki Adet</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">
                {data.summary.totalQuantityAssigned.toLocaleString('tr-TR')}
              </div>
            </CardContent>
          </Card>
          <Card
            className="border-red-200 bg-red-50 cursor-pointer"
            onClick={() => onShowCriticalStock?.(selectedLocationId)}
            role={onShowCriticalStock ? 'button' : undefined}
            tabIndex={onShowCriticalStock ? 0 : undefined}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-red-700">Kritik Malzeme</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-700">
                {data.summary.totalCriticalItems.toLocaleString('tr-TR')}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="min-h-[320px]">
        <CardHeader>
          <CardTitle>Stok Listesi</CardTitle>
        </CardHeader>
        <CardContent className="inventory-scroll max-h-[65vh] overflow-auto px-0">
          <Table>
            <TableHeader className="sticky top-0 bg-white">
              <TableRow>
                <TableHead className="pl-6">Malzeme</TableHead>
                <TableHead>Depoda</TableHead>
                <TableHead>Zimmette</TableHead>
                <TableHead>Toplam</TableHead>
                <TableHead>Min. Stok</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead className="pr-6 text-right">Lokasyonlar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-slate-500">
                    Veriler yükleniyor...
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && error && (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-destructive">
                    {error}
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && !error && data && data.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-slate-500">
                    Seçilen filtrelere göre malzeme bulunamadı.
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                !error &&
                data &&
                data.items.map((item) => (
                  <TableRow
                    key={item.itemId}
                    className={item.isBelowMinStock ? 'bg-rose-50/70' : undefined}
                  >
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
                    <TableCell>{item.totalInSystem.toLocaleString('tr-TR')}</TableCell>
                    <TableCell>{item.minStock ?? '—'}</TableCell>
                    <TableCell>
                      <Badge variant={item.isBelowMinStock ? 'destructive' : 'secondary'}>
                        {item.isBelowMinStock ? 'Kritik' : 'Normal'}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      {item.locations && item.locations.length > 0 ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleRow(item.itemId)}
                        >
                          {expandedRows[item.itemId] ? 'Gizle' : 'Göster'}
                        </Button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              {!isLoading &&
                !error &&
                data &&
                data.items.map((item) => (
                  expandedRows[item.itemId] &&
                  item.locations &&
                  item.locations.length > 0 && (
                    <TableRow key={`${item.itemId}-locations`} className="bg-slate-50">
                      <TableCell colSpan={7}>
                        <div className="pl-6 pr-6">
                          <p className="text-sm font-semibold text-slate-700 mb-2">
                            Lokasyon dağılımı
                          </p>
                          <div className="grid gap-2 md:grid-cols-3">
                            {item.locations.map((loc) => (
                              <div
                                key={`${item.itemId}-${loc.locationId}`}
                                className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700"
                              >
                                <p className="font-semibold">
                                  {loc.locationName}
                                  {loc.locationCode ? ` (${loc.locationCode})` : ''}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {loc.quantityOnHand.toLocaleString('tr-TR')} adet
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default EquipmentStockOverview;
