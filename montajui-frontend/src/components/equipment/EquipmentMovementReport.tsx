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
import { Download, ArrowUp, ArrowDown, Slash, RefreshCcw, AlertTriangle } from 'lucide-react';

type MovementFilters = {
  startDate: string;
  endDate: string;
  itemId: string;
  personnelId: string;
  selectedTypes: string[];
};

type MovementReportRow = {
  movementId: number;
  createdAt: string;
  movementType: string;
  itemId: number;
  itemName: string;
  itemCode?: string | null;
  quantity: number;
  personnelId?: number | null;
  personnelName?: string | null;
  reason?: string | null;
};

type MovementReportSummary = {
  totalCount: number;
  quantityByMovementType: Record<string, number>;
};

type MovementReportResponse =
  | MovementReportRow[]
  | {
      rows?: MovementReportRow[];
      summary?: MovementReportSummary;
    };

const movementTypeOptions: Array<{ value: string; label: string }> = [
  { value: 'OUT', label: 'Çıkış' },
  { value: 'IN', label: 'Giriş' },
  { value: 'SCRAP', label: 'Hurda' },
  { value: 'LOST', label: 'Kayıp' },
  { value: 'ADJUST', label: 'Düzeltme' },
];

const movementTypeLabels: Record<string, string> = {
  OUT: 'Çıkış',
  IN: 'Giriş',
  SCRAP: 'Hurda',
  LOST: 'Kayıp',
  ADJUST: 'Düzeltme',
};

const movementTypeMeta: Record<
  string,
  { label: string; bg: string; fg: string; icon: typeof ArrowUp }
> = {
  OUT: { label: 'Çıkış', bg: 'bg-red-50', fg: 'text-red-600', icon: ArrowUp },
  IN: { label: 'Giriş', bg: 'bg-emerald-50', fg: 'text-emerald-700', icon: ArrowDown },
  SCRAP: { label: 'Hurda', bg: 'bg-amber-50', fg: 'text-amber-600', icon: Slash },
  LOST: { label: 'Kayıp', bg: 'bg-rose-50', fg: 'text-rose-600', icon: AlertTriangle },
  ADJUST: { label: 'Düzeltme', bg: 'bg-slate-100', fg: 'text-slate-700', icon: RefreshCcw },
};

const getQuantityBadge = (movementType: string) => {
  const positive = new Set(['IN', 'ADJUST']);
  const negative = new Set(['OUT', 'SCRAP', 'LOST']);
  if (positive.has(movementType)) {
    return { sign: '+', color: 'text-emerald-600' };
  }
  return { sign: '-', color: 'text-rose-600' };
};

const formatDateInputValue = (value: Date) => value.toISOString().slice(0, 10);

const now = new Date();
const defaultStart = new Date(now);
defaultStart.setDate(now.getDate() - 30);

const initialFilters: MovementFilters = {
  startDate: formatDateInputValue(defaultStart),
  endDate: formatDateInputValue(now),
  itemId: 'all',
  personnelId: 'all',
  selectedTypes: movementTypeOptions.map((opt) => opt.value),
};

interface Props {
  items: EquipmentItem[];
}

const EquipmentMovementReport = ({ items }: Props) => {
  const [filters, setFilters] = useState<MovementFilters>(initialFilters);
  const [rows, setRows] = useState<MovementReportRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const personnelQuery = useMemo(() => ({ employmentStatus: 'Active' }), []);
  const { data: personnelList } = usePersonnelList(personnelQuery);

  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<MovementReportResponse>('/api/inventory/movements/report', {
        params: {
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
          movementTypes:
            filters.selectedTypes.length === movementTypeOptions.length
              ? undefined
              : filters.selectedTypes.join(','),
          itemId: filters.itemId === 'all' ? undefined : Number(filters.itemId),
          personnelId: filters.personnelId === 'all' ? undefined : Number(filters.personnelId),
        },
      });

      const payload = response.data;
      const payloadRows = Array.isArray(payload) ? payload : payload.rows ?? [];
      setRows(payloadRows);
    } catch (err) {
      console.error('Movement report failed', err);
      setRows([]);
      setError('Hareket raporu yüklenemedi.');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  const handleFilterChange = (key: keyof MovementFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleMovementTypeToggle = (value: string) => {
    setFilters((prev) => {
      const exists = prev.selectedTypes.includes(value);
      if (exists) {
        return { ...prev, selectedTypes: prev.selectedTypes.filter((t) => t !== value) };
      }
      return { ...prev, selectedTypes: [...prev.selectedTypes, value] };
    });
  };

  const formatDateTime = (value: string): { date: string; time: string } => {
    const normalized = value.endsWith('Z') ? value : `${value}Z`;
    const parsed = new Date(normalized);
    if (Number.isNaN(parsed.getTime())) {
      return { date: '—', time: '' };
    }
    return {
      date: parsed.toLocaleDateString('tr-TR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }),
      time: parsed.toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
    };
  };

  const handleExportCsv = () => {
    if (rows.length === 0) {
      return;
    }
    const header = [
      'Tarih',
      'Saat',
      'Hareket Türü',
      'Malzeme ID',
      'Malzeme',
      'Malzeme Kodu',
      'Miktar',
      'Personel ID',
      'Personel',
      'Açıklama',
    ];

    const csvRows = rows.map((row) => {
      const formatted = formatDateTime(row.createdAt);
      return [
        formatted.date,
        formatted.time,
        movementTypeLabels[row.movementType] ?? row.movementType,
        row.itemId,
        row.itemName,
        row.itemCode ?? '',
        row.quantity,
        row.personnelId ?? '',
        row.personnelName ?? 'Depo',
        row.reason ?? '',
      ];
    });

    const csvContent = [header, ...csvRows]
      .map((line) => line.join(';'))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `hareket_raporu_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    setFilters(initialFilters);
    setTimeout(() => {
      void fetchReport();
    }, 0);
  };

  return (
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_auto_auto_1fr]">
      <div className="mb-8 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-slate-900 text-2xl font-bold">Hareket Raporu</h2>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={handleExportCsv} disabled={rows.length === 0}>
            <Download className="mr-2 size-4" />
            CSV Aktar
          </Button>

        </div>
      </div>

      <Card className="mb-8">
            <CardContent className="space-y-4 !pt-6">
              <div className="grid gap-4 md:grid-cols-4">
                <div className="space-y-1">
                  <Label htmlFor="startDate">Başlangıç tarihi</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={filters.startDate}
                    onChange={(e) => handleFilterChange('startDate', e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="endDate">Bitiş tarihi</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={filters.endDate}
                    onChange={(e) => handleFilterChange('endDate', e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="itemId">Malzeme</Label>
                  <Select
                    value={filters.itemId}
                    onValueChange={(value) => handleFilterChange('itemId', value)}
                  >
                    <SelectTrigger id="itemId">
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
                <div className="space-y-1">
                  <Label htmlFor="personnelId">Personel</Label>
                  <Select
                    value={filters.personnelId}
                    onValueChange={(value) => handleFilterChange('personnelId', value)}
                  >
                    <SelectTrigger id="personnelId">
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
              </div>
                      
              <div className="space-y-2">
                <Label>Hareket türleri</Label>
                <div className="flex flex-wrap gap-2">
                  {movementTypeOptions.map((option) => {
                    const isActive = filters.selectedTypes.includes(option.value);
                    return (
                      <Button
                        key={option.value}
                        type="button"
                        variant={isActive ? 'filter' : 'outline'}
                        onClick={() => handleMovementTypeToggle(option.value)}
                      >
                        {option.label}
                      </Button>
                    );
                  })}
              <Button type="button" variant="outline" onClick={handleClear} disabled={isLoading}>
                Temizle
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="row-start-4 row-end-5 min-h-0 overflow-hidden rounded-lg border border-slate-200 bg-white inventory-scroll">
          <Table className="w-full">
            <TableHeader>
              <TableRow>
                <TableHead className='pl-3'>Tarih & Saat</TableHead>
                <TableHead >Hareket</TableHead>
                <TableHead >Malzeme</TableHead>
                <TableHead >Miktar</TableHead>
                <TableHead >Personel</TableHead>
                <TableHead >Açıklama</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-slate-500">
                    Veriler yükleniyor...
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
                    Seçilen filtrelere göre hareket bulunamadı.
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                !error &&
                rows.map((row) => (
                  <TableRow key={row.movementId} className="hover:bg-slate-50">
                    <TableCell>
                      {(() => {
                        const formatted = formatDateTime(row.createdAt);
                        return (
                          <div className="pl-1 text-sm">
                            <div className="text-slate-900">{formatted.date}</div>
                            <div className="text-slate-600">{formatted.time}</div>
                          </div>
                        );
                      })()}
                    </TableCell>
                    <TableCell>
                      {(() => {
                        const meta = movementTypeMeta[row.movementType] ?? {
                          label: movementTypeLabels[row.movementType] ?? row.movementType,
                          bg: 'bg-slate-100',
                          fg: 'text-slate-700',
                          icon: ArrowDown,
                        };
                        const Icon = meta.icon;
                        return (
                          <span
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${meta.bg} ${meta.fg}`}
                          >
                            <Icon className="size-3" />
                            {meta.label}
                          </span>
                        );
                      })()}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-900">{row.itemName}</span>
                        <span className="text-xs text-slate-500">{row.itemCode ?? '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-left font-semibold">
                      <span
                        className={`text-left font-semibold ${
                          getQuantityBadge(row.movementType).color
                        }`}
                      >
                        {getQuantityBadge(row.movementType).sign}
                        {row.quantity.toLocaleString('tr-TR')}
                      </span>
                    </TableCell>
                    <TableCell>
                      {row.personnelName ?? (
                        <span className="text-slate-400">Depo</span>
                      )}
                    </TableCell>
                    <TableCell className="pr-6 text-sm text-slate-700">
                      {row.reason ?? '—'}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
      </div>
    </div>
  );
};

export default EquipmentMovementReport;
