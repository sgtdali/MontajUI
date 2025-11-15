import { useCallback, useEffect, useMemo, useState } from 'react';
import type { EquipmentItem } from './EquipmentList';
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
import { usePersonnelList } from '../../hooks/usePersonnelData';

type MovementTypeFilter = 'ALL' | 'SCRAP' | 'LOST';

type ScrapLossRow = {
  movementId: number;
  createdAt: string;
  movementType: 'SCRAP' | 'LOST';
  itemId: number;
  itemName: string;
  itemCode: string;
  quantity: number;
  personnelId?: number | null;
  personnelName?: string | null;
  reason?: string | null;
};

type ScrapLossFilters = {
  startDate: string;
  endDate: string;
  movementType: MovementTypeFilter;
  itemId: string;
  personnelId: string;
};

const formatDateInputValue = (date: Date) => date.toISOString().slice(0, 10);

const defaultEnd = new Date();
const defaultStart = new Date(new Date().setDate(defaultEnd.getDate() - 30));

const initialFilters: ScrapLossFilters = {
  startDate: formatDateInputValue(defaultStart),
  endDate: formatDateInputValue(defaultEnd),
  movementType: 'ALL',
  itemId: 'all',
  personnelId: 'all',
};

interface Props {
  items: EquipmentItem[];
}

const movementTypeLabels: Record<'SCRAP' | 'LOST', string> = {
  SCRAP: 'Hurda',
  LOST: 'Kayıp',
};

export default function EquipmentScrapLossReport({ items }: Props) {
  const [filters, setFilters] = useState<ScrapLossFilters>(initialFilters);
  const [rows, setRows] = useState<ScrapLossRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const personnelQuery = useMemo(() => ({ employmentStatus: 'Active' }), []);
  const { data: personnelList } = usePersonnelList(personnelQuery);

  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<ScrapLossRow[]>('/api/inventory/scrap-loss', {
        params: {
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
          movementType: filters.movementType === 'ALL' ? undefined : filters.movementType,
          itemId: filters.itemId === 'all' ? undefined : filters.itemId,
          personnelId: filters.personnelId === 'all' ? undefined : filters.personnelId,
        },
      });
      setRows(response.data);
    } catch (err) {
      console.error('Scrap/loss report failed', err);
      setError('Rapor yüklenemedi.');
      setRows([]);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  const handleInputChange = (key: keyof ScrapLossFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleClear = () => {
    setFilters(initialFilters);
  };

  const handleExportCsv = () => {
    if (rows.length === 0) {
      return;
    }
    const header = [
      'Tarih',
      'Tür',
      'Malzeme',
      'Malzeme Kodu',
      'Miktar',
      'Personel',
      'Açıklama',
    ];
    const csvRows = rows.map((row) => [
      new Date(row.createdAt).toLocaleString('tr-TR'),
      movementTypeLabels[row.movementType],
      row.itemName,
      row.itemCode,
      row.quantity.toString(),
      row.personnelName ?? 'Depo',
      row.reason ?? '',
    ]);
    const csv = [header, ...csvRows]
      .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hurda-kayip-raporu-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="p-8 space-y-6">
      <div className="space-y-1">
        <h2 className="text-slate-900 text-xl font-bold">Hurda & Kayıp Raporu</h2>
        <p className="text-sm text-slate-600">
          Hurda ve kayıp kayıtlarını filtreleyerek görüntüleyin.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtreler</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="startDate">Başlangıç Tarihi</Label>
              <Input
                id="startDate"
                type="date"
                value={filters.startDate}
                onChange={(event) => handleInputChange('startDate', event.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="endDate">Bitiş Tarihi</Label>
              <Input
                id="endDate"
                type="date"
                value={filters.endDate}
                onChange={(event) => handleInputChange('endDate', event.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <Label>İşlem Türü</Label>
              <Select
                value={filters.movementType}
                onValueChange={(value: MovementTypeFilter) => handleInputChange('movementType', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Tümü" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tümü</SelectItem>
                  <SelectItem value="SCRAP">Hurda</SelectItem>
                  <SelectItem value="LOST">Kayıp</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Malzeme</Label>
              <Select
                value={filters.itemId}
                onValueChange={(value) => handleInputChange('itemId', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Malzeme seçin" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tümü</SelectItem>
                  {items.map((item) => (
                    <SelectItem key={item.equipmentItemID} value={String(item.equipmentItemID)}>
                      {item.kalemTanim}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <Label>Personel</Label>
              <Select
                value={filters.personnelId}
                onValueChange={(value) => handleInputChange('personnelId', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Personel seçin" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tümü</SelectItem>
                  {(personnelList ?? []).map((person) => (
                    <SelectItem key={person.personnelId} value={String(person.personnelId)}>
                      {person.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-3">
              <Button type="button" onClick={fetchReport} disabled={isLoading}>
                Filtreleri Uygula
              </Button>
              <Button type="button" variant="outline" onClick={handleClear} disabled={isLoading}>
                Temizle
              </Button>
              <Button type="button" variant="outline" onClick={handleExportCsv} disabled={rows.length === 0}>
                CSV Aktar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="min-h-[300px]">
        <CardHeader>
          <CardTitle>İşlem Listesi</CardTitle>
        </CardHeader>
        <CardContent className="inventory-scroll max-h-[60vh] overflow-auto px-0">
          <Table>
            <TableHeader className="sticky top-0 bg-white">
              <TableRow>
                <TableHead className="pl-6">İşlem Tarihi</TableHead>
                <TableHead>İşlem Türü</TableHead>
                <TableHead>Malzeme</TableHead>
                <TableHead>Miktar</TableHead>
                <TableHead>Personel</TableHead>
                <TableHead className="pr-6">Açıklama</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-slate-500">
                    Rapor yükleniyor...
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && error && (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-destructive">
                    {error}
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && !error && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-slate-500">
                    Seçilen filtrelere göre kayıt bulunamadı.
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                !error &&
                rows.map((row) => (
                  <TableRow key={row.movementId} className="hover:bg-slate-50">
                    <TableCell className="pl-6">
                      {new Date(row.createdAt).toLocaleString('tr-TR')}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={row.movementType === 'SCRAP' ? 'secondary' : 'destructive'}
                        className="text-xs"
                      >
                        {movementTypeLabels[row.movementType]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-slate-900">{row.itemName}</span>
                        <span className="text-xs text-slate-500">{row.itemCode}</span>
                      </div>
                    </TableCell>
                    <TableCell>{row.quantity}</TableCell>
                    <TableCell>{row.personnelName ?? 'Depo'}</TableCell>
                    <TableCell className="pr-6">{row.reason ?? '—'}</TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
