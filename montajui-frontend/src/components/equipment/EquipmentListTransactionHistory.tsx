import { useMemo, useState } from 'react';
import type { FC } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '../ui/table';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../ui/select';
import { Search, ArrowDownToLine, ArrowUpFromLine, Calendar } from 'lucide-react';

// EquipmentList.tsx'teki TransactionRecord ile uyumlu tip
export type EquipmentTransaction = {
  id: string;
  productId: number;
  productName: string;
  sku: string;
  type: 'entry' | 'exit' | 'scrap'; // burada entry/exit/hurda geliyor
  quantity: number;
  reason: string;
  date: string; // "dd.mm.yyyy" gibi string
  time: string; // "HH:MM"
  user?: string; // opsiyonel
};

interface Props {
  transactions: EquipmentTransaction[];
}

const EquipmentListTransactionHistory: FC<Props> = ({ transactions }) => {
  // filtreler
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'in' | 'out'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');

  // entry/exit → in/out eşlemesi
  const normalized = useMemo(
    () =>
      transactions.map(t => ({
        ...t,
        ioType: t.type === 'entry' ? 'in' as const : 'out' as const,
        // Date objesi oluştur (tarih filtrelemede kullanılacak)
        _dateObj: toDate(t.date, t.time),
      })),
    [transactions]
  );

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 3600 * 1000);

    return normalized.filter(t => {
      const matchesSearch =
        !term ||
        t.productName.toLowerCase().includes(term) ||
        (t.sku ?? '').toLowerCase().includes(term) ||
        (t.user ?? '').toLowerCase().includes(term) ||
        (t.reason ?? '').toLowerCase().includes(term);

      const matchesType = typeFilter === 'all' || t.ioType === typeFilter;

      let matchesDate = true;
      if (dateFilter === 'today') {
        matchesDate = t._dateObj >= startOfToday;
      } else if (dateFilter === 'week') {
        matchesDate = t._dateObj >= weekAgo;
      } else if (dateFilter === 'month') {
        matchesDate = t._dateObj >= monthAgo;
      }

      return matchesSearch && matchesType && matchesDate;
    });
  }, [normalized, searchTerm, typeFilter, dateFilter]);

  const totalIn = useMemo(
    () => normalized.filter(t => t.ioType === 'in').reduce((s, t) => s + t.quantity, 0),
    [normalized]
  );
  const totalOut = useMemo(
    () => normalized.filter(t => t.ioType === 'out').reduce((s, t) => s + t.quantity, 0),
    [normalized]
  );

  return (
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_auto_auto_1fr]">
      {/* Başlık */}
      <div className="mb-8 row-start-1 row-end-2">
        <h2 className="mb-1 text-slate-900 text-xl font-bold">İşlem Geçmişi</h2>
        <p className="text-slate-600">Tüm stok giriş ve çıkış kayıtları</p>
      </div>

      {/* Özet kartlar */}
      <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-3 row-start-2 row-end-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle>Toplam Giriş</CardTitle>
            <ArrowDownToLine className="size-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-slate-900">{totalIn} adet</div>
            <p className="mt-1 text-slate-600">Toplam stok girişi</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle>Toplam Çıkış</CardTitle>
            <ArrowUpFromLine className="size-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-slate-900">{totalOut} adet</div>
            <p className="mt-1 text-slate-600">Toplam stok çıkışı</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle>Net Değişim</CardTitle>
            <Calendar className="size-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-slate-900">{totalIn - totalOut} adet</div>
            <p className="mt-1 text-slate-600">Giriş − Çıkış</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtreler */}
      <div className="mb-6 row-start-3 row-end-4">
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 transform text-slate-400" />
            <Input
              placeholder="Ara... (ürün, SKU, kullanıcı, açıklama)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <Select value={typeFilter} onValueChange={(v: any) => setTypeFilter(v)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="İşlem Tipi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tüm İşlemler</SelectItem>
              <SelectItem value="in">Sadece Giriş</SelectItem>
              <SelectItem value="out">Sadece Çıkış</SelectItem>
            </SelectContent>
          </Select>

          <Select value={dateFilter} onValueChange={(v: any) => setDateFilter(v)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Tarih Filtresi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tüm Zamanlar</SelectItem>
              <SelectItem value="today">Bugün</SelectItem>
              <SelectItem value="week">Son 7 Gün</SelectItem>
              <SelectItem value="month">Son 30 Gün</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tablo */}
      <div className="row-start-4 row-end-5 min-h-0 overflow-hidden rounded-lg border border-slate-200 bg-white inventory-scroll">
          <Table className="w-full">
          <TableHeader>
            <TableRow>
              <TableHead>Tarih & Saat</TableHead>
              <TableHead>İşlem</TableHead>
              <TableHead>Ürün</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Miktar</TableHead>
              <TableHead>Açıklama</TableHead>
              <TableHead>Kullanıcı</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-slate-600">
                  İşlem kaydı bulunamadı
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <div className="text-slate-900">{t.date}</div>
                    <div className="text-slate-600">{t.time}</div>
                  </TableCell>
                  <TableCell>
                    {t.ioType === 'in' ? (
                      <Badge className="bg-green-600">
                        <ArrowDownToLine className="mr-1 size-3" />
                        Giriş
                      </Badge>
                    ) : (
                      <Badge className="bg-red-600">
                        <ArrowUpFromLine className="mr-1 size-3" />
                        Çıkış
                      </Badge>
                      
                    )}
                  </TableCell>
                  <TableCell>{t.productName}</TableCell>
                  <TableCell className="text-slate-600">{t.sku}</TableCell>
                  <TableCell>
                    <span className={t.ioType === 'in' ? 'text-green-600' : 'text-red-600'}>
                      {t.ioType === 'in' ? '+' : '-'}
                      {t.quantity}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-slate-600">{t.reason}</TableCell>
                  <TableCell className="text-slate-600">{t.user ?? '-'}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

// "dd.mm.yyyy" ya da "dd/mm/yyyy" tarzı string + "HH:MM" → Date
function toDate(dateStr: string, timeStr?: string) {
  // Basit normalize: rakam olmayanları noktaya çevir
  const d = dateStr.replace(/[^\d]/g, '.').split('.').filter(Boolean);
  // d: [dd, mm, yyyy] bekliyoruz
  const dd = parseInt(d[0] || '1', 10);
  const mm = parseInt(d[1] || '1', 10) - 1;
  const yyyy = parseInt(d[2] || '2000', 10);

  let hh = 0, min = 0;
  if (timeStr) {
    const t = timeStr.split(':');
    hh = parseInt(t[0] || '0', 10);
    min = parseInt(t[1] || '0', 10);
  }

  return new Date(yyyy, mm, dd, hh, min, 0, 0);
}

export default EquipmentListTransactionHistory;
