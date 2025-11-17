import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Filter } from 'lucide-react';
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

type ActiveAssignmentRow = {
  assignmentId: number;
  itemId: number;
  itemName: string;
  itemCode?: string | null;
  personnelId: number;
  personnelName: string;
  quantityRemaining: number;
  assignedAt: string;
  daysInUse: number;
  agingBucket?: string | null;
};

type ActiveAssignmentsSummary = {
  totalCount: number;
  bucket0To30: number;
  bucket31To60: number;
  bucket61To90: number;
  bucket90Plus: number;
};

type ActiveAssignmentsReport =
  | ActiveAssignmentRow[]
  | {
      rows: ActiveAssignmentRow[];
      summary?: ActiveAssignmentsSummary;
    };

type Filters = {
  itemId: string;
  personnelId: string;
  aging: 'ALL' | '30' | '60' | '90';
  assignedFrom: string;
  assignedTo: string;
};

const initialFilters: Filters = {
  itemId: 'all',
  personnelId: 'all',
  aging: 'ALL',
  assignedFrom: '',
  assignedTo: '',
};

interface Props {
  items: EquipmentItem[];
}

const formatDateInputValue = (value: string) => (value ? value.slice(0, 10) : '');

const agingOptions: Array<{ value: Filters['aging']; label: string }> = [
  { value: 'ALL', label: 'Tümü' },
  { value: '30', label: '> 30 gün' },
  { value: '60', label: '> 60 gün' },
  { value: '90', label: '> 90 gün' },
];

const agingColors: Record<string, string> = {
  '0-30': 'bg-emerald-100 text-emerald-800',
  '31-60': 'bg-amber-100 text-amber-900',
  '61-90': 'bg-orange-100 text-orange-900',
  '90+': 'bg-red-100 text-red-800',
};

const getBucketLabel = (bucket?: string | null) => {
  if (!bucket) return '—';
  return bucket;
};

const buildSummaryFromRows = (rows: ActiveAssignmentRow[]): ActiveAssignmentsSummary => {
  const summary: ActiveAssignmentsSummary = {
    totalCount: rows.length,
    bucket0To30: 0,
    bucket31To60: 0,
    bucket61To90: 0,
    bucket90Plus: 0,
  };

  rows.forEach((row) => {
    const bucket = (row.agingBucket ?? '').toUpperCase();
    if (bucket === '0-30') summary.bucket0To30 += 1;
    else if (bucket === '31-60') summary.bucket31To60 += 1;
    else if (bucket === '61-90') summary.bucket61To90 += 1;
    else if (bucket === '90+') summary.bucket90Plus += 1;
  });

  return summary;
};

const EquipmentListAssignments = ({ items }: Props) => {
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [rows, setRows] = useState<ActiveAssignmentRow[]>([]);
  const [summary, setSummary] = useState<ActiveAssignmentsSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const personnelQuery = useMemo(() => ({ employmentStatus: 'Active' }), []);
  const { data: personnelList } = usePersonnelList(personnelQuery);

  const fetchAssignments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<ActiveAssignmentsReport>(
        '/api/inventory/reports/active-assignments',
        {
          params: {
            itemId: filters.itemId === 'all' ? undefined : Number(filters.itemId),
            personnelId: filters.personnelId === 'all' ? undefined : Number(filters.personnelId),
            aging: filters.aging === 'ALL' ? undefined : filters.aging,
            assignedFrom: filters.assignedFrom || undefined,
            assignedTo: filters.assignedTo || undefined,
          },
        },
      );

      const payload = response.data;
      const payloadRows = Array.isArray(payload) ? payload : payload.rows ?? [];
      const payloadSummary = Array.isArray(payload) ? null : payload.summary ?? null;

      setRows(payloadRows);
      setSummary(payloadSummary ?? buildSummaryFromRows(payloadRows));
    } catch (err) {
      console.error('Active assignments report failed', err);
      setRows([]);
      setSummary(null);
      setError('Aktif zimmetler yüklenirken hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void fetchAssignments();
  }, [fetchAssignments]);

  const handleFilterChange = (key: keyof Filters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleClear = () => {
    setFilters(initialFilters);
    setTimeout(() => {
      void fetchAssignments();
    }, 0);
  };

  const formatDate = (value: string) => {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? '—' : parsed.toLocaleDateString('tr-TR');
  };

  const handleExportCsv = () => {
    if (rows.length === 0) {
      return;
    }
    const header = [
      'Zimmet ID',
      'Personel ID',
      'Personel',
      'Malzeme ID',
      'Malzeme',
      'Malzeme Kodu',
      'Miktar',
      'Zimmet Tarihi',
      'Gün Sayısı',
      'Yaşlandırma',
    ];

    const csvRows = rows.map((row) => [
      row.assignmentId,
      row.personnelId,
      row.personnelName,
      row.itemId,
      row.itemName,
      row.itemCode ?? '',
      row.quantityRemaining,
      formatDate(row.assignedAt),
      row.daysInUse,
      getBucketLabel(row.agingBucket),
    ]);

    const csvContent = [header, ...csvRows]
      .map((line) => line.join(';'))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `aktif_zimmetler_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const highlightClass = (days: number) => {
    if (days > 90) return 'text-red-600 font-semibold';
    if (days > 60) return 'text-orange-600 font-semibold';
    if (days > 30) return 'text-amber-600';
    return 'text-slate-700';
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-slate-900 text-2xl font-bold">Aktif Zimmetler</h2>
          <p className="text-sm text-slate-600">
            Personellerde bulunan tüm malzemeleri yaşlandırma bilgisiyle birlikte görüntüleyin.
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={handleExportCsv} disabled={rows.length === 0}>
            <Download className="mr-2 size-4" />
            CSV Aktar
          </Button>
          <Button variant="ghost" onClick={() => void fetchAssignments()} disabled={isLoading}>
            <Filter className="mr-2 size-4" />
            Filtreleri Uygula
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtreler</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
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

            <div className="space-y-1">
              <Label htmlFor="aging">Yaşlandırma</Label>
              <Select
                value={filters.aging}
                onValueChange={(value: Filters['aging']) => handleFilterChange('aging', value)}
              >
                <SelectTrigger id="aging">
                  <SelectValue placeholder="Yaşlandırma seçin" />
                </SelectTrigger>
                <SelectContent>
                  {agingOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="assignedFrom">Başlangıç Tarihi</Label>
              <Input
                id="assignedFrom"
                type="date"
                value={formatDateInputValue(filters.assignedFrom)}
                onChange={(e) => handleFilterChange('assignedFrom', e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="assignedTo">Bitiş Tarihi</Label>
              <Input
                id="assignedTo"
                type="date"
                value={formatDateInputValue(filters.assignedTo)}
                onChange={(e) => handleFilterChange('assignedTo', e.target.value)}
              />
            </div>
            <div className="flex items-end gap-3">
              <Button type="button" onClick={() => void fetchAssignments()} disabled={isLoading}>
                Filtreleri Uygula
              </Button>
              <Button type="button" variant="outline" onClick={handleClear} disabled={isLoading}>
                Temizle
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {summary && (
        <div className="grid gap-4 md:grid-cols-5">
          <Card className="bg-slate-900 text-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Toplam Aktif Zimmet</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{summary.totalCount}</div>
            </CardContent>
          </Card>
          {([
            { label: '0-30 gün', value: summary.bucket0To30, color: 'text-emerald-700' },
            { label: '31-60 gün', value: summary.bucket31To60, color: 'text-amber-700' },
            { label: '61-90 gün', value: summary.bucket61To90, color: 'text-orange-700' },
            { label: '90+ gün', value: summary.bucket90Plus, color: 'text-red-700' },
          ]).map((bucket) => (
            <Card key={bucket.label}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-slate-600">
                  {bucket.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${bucket.color}`}>{bucket.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card className="min-h-[320px]">
        <CardHeader>
          <CardTitle>Zimmet Listesi</CardTitle>
        </CardHeader>
        <CardContent className="inventory-scroll max-h-[60vh] overflow-auto px-0">
          <Table>
            <TableHeader className="sticky top-0 bg-white">
              <TableRow>
                <TableHead className="pl-6">Personel</TableHead>
                <TableHead>Malzeme</TableHead>
                <TableHead className="text-right">Miktar</TableHead>
                <TableHead>Zimmet Tarihi</TableHead>
                <TableHead>Gün Sayısı</TableHead>
                <TableHead className="pr-6">Yaşlandırma</TableHead>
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
                    Seçilen filtrelere göre aktif zimmet bulunamadı.
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                !error &&
                rows.map((row) => (
                  <TableRow key={row.assignmentId} className="hover:bg-slate-50">
                    <TableCell className="pl-6">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-900">{row.personnelName}</span>
                        <span className="text-xs text-slate-500">ID: {row.personnelId}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-900">{row.itemName}</span>
                        <span className="text-xs text-slate-500">{row.itemCode ?? '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-semibold text-slate-900">
                      {row.quantityRemaining.toLocaleString('tr-TR')} adet
                    </TableCell>
                    <TableCell>{formatDate(row.assignedAt)}</TableCell>
                    <TableCell className={highlightClass(row.daysInUse)}>
                      {row.daysInUse} gün
                    </TableCell>
                    <TableCell className="pr-6">
                      {row.agingBucket ? (
                        <Badge className={agingColors[row.agingBucket] ?? 'bg-slate-200 text-slate-700'}>
                          {getBucketLabel(row.agingBucket)}
                        </Badge>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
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

export default EquipmentListAssignments;
