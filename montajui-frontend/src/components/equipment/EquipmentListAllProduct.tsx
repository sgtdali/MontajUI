// src/components/inventory/EquipmentListAllProduct.tsx
import { useMemo, useState } from 'react';
import type { EquipmentItem } from './EquipmentList'; // aynı tip tanımını kullanıyoruz
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '../ui/table';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../ui/select';
import { Plus, Search, Pencil, Trash2, X } from 'lucide-react';
import { Switch } from '../ui/switch';
import { useAuth } from '../../context/AuthContext';

interface EquipmentListAllProductProps {
  items: EquipmentItem[];
  lowStockOnly: boolean;
  lowStockThreshold?: number;

  // Entegrasyon: mevcut sayfanızdaki handler'lar
  onAddNew: () => void;                // Yeni malzeme (drawer aç)
  onEdit: (item: EquipmentItem) => void;
  onDelete: (id: number) => void;

  // CSV import (file input'ı tetikleyecek)
  onImportCsv: () => void;
  isImporting: boolean;
}

export function EquipmentListAllProduct({
  items,
  lowStockOnly,
  lowStockThreshold = 25,
  onAddNew,
  onEdit,
  onDelete,
  onImportCsv,
  isImporting,
}: EquipmentListAllProductProps) {
  const { hasRole } = useAuth();
  const isAdmin = hasRole('Admin');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [belowMinOnly, setBelowMinOnly] = useState(false);
  const [overdueCalibrationOnly, setOverdueCalibrationOnly] = useState(false);
  const fontFamily =
    'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", Segoe UI Symbol, "Noto Color Emoji"';
  const headerColor = 'hsl(var(--muted-foreground))';

  const categories = useMemo(() => {
    const set = new Set<string>(['all']);
    items.forEach((i) => i.anaGrup && set.add(i.anaGrup));
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((it) => {
      const matchesSearch =
        !q ||
        it.kalemTanim.toLowerCase().includes(q) ||
        it.kalemNo.toLowerCase().includes(q);
      const matchesCategory =
        categoryFilter === 'all' || (it.anaGrup ?? '') === categoryFilter;
      const qty = it.stok ?? 0;
      const minStock = it.minStock ?? 0;
      const isBelowMin = minStock > 0 && qty < minStock;
      const matchesLowStock =
        !lowStockOnly || (it.stok ?? 0) <= lowStockThreshold;
      const matchesMinFilter = !belowMinOnly || isBelowMin;
      const matchesCalibration =
        !overdueCalibrationOnly ||
        (it.calibrationStatus ?? '').toUpperCase() === 'OVERDUE';

      return (
        matchesSearch &&
        matchesCategory &&
        matchesLowStock &&
        matchesMinFilter &&
        matchesCalibration
      );
    });
  }, [
    items,
    searchTerm,
    categoryFilter,
    lowStockOnly,
    lowStockThreshold,
    belowMinOnly,
    overdueCalibrationOnly,
  ]);

  const clearSearch = () => setSearchTerm('');

  return (
    <div
      className="p-8 grid h-full min-h-0 grid-rows-[auto_1fr]"
      style={{ fontFamily }}
    >
      <div className="mb-8 row-start-1 row-end-2">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-slate-900 text-2xl font-bold">
              {lowStockOnly ? 'Düşük Stoklu Ürünler' : 'Tüm Ürünler'}
            </h2>
          </div>
          <div className="flex gap-2">
            {isAdmin && (
              <Button variant="outline" onClick={onImportCsv} disabled={isImporting}>
                {isImporting ? 'Yükleniyor...' : 'CSV Yükle'}
              </Button>
            )}
            <Button onClick={onAddNew}>
              <Plus className="mr-2 size-4" />
              Ürün Ekle
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 transform text-slate-400" />
            <Input
              placeholder="Ürün ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-10"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
                aria-label="Aramayı temizle"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Kategori seçin" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((c) => (
                <SelectItem key={c} value={c}>
                  {c === 'all' ? 'Tüm Kategoriler' : c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 rounded-full border border-slate-200 px-4 py-1">
              <Switch
                id="below-min-toggle"
                checked={belowMinOnly}
                onCheckedChange={setBelowMinOnly}
              />
              <label
                htmlFor="below-min-toggle"
                className="text-sm font-medium text-slate-700"
              >
                Sadece minimum stok altı
              </label>
            </div>
            <div className="flex items-center gap-3 rounded-full border border-amber-200 px-4 py-1">
              <Switch
                id="overdue-calibration-toggle"
                checked={overdueCalibrationOnly}
                onCheckedChange={setOverdueCalibrationOnly}
              />
              <label
                htmlFor="overdue-calibration-toggle"
                className="text-sm font-medium text-amber-900"
              >
                Kalibrasyonu gecikmiş
              </label>
            </div>
          </div>
        </div>
      </div>

      <div className="row-start-2 row-end-3 min-h-0 overflow-hidden rounded-lg border border-slate-200 bg-white inventory-scroll">
        <Table className="w-full">
          <TableHeader className="sticky top-0 z-10 bg-white">
            <TableRow style={{ color: headerColor }}>
              <TableHead className="w-[25%] min-w-[300px] pl-6" style={{ color: headerColor }}>Ürün Adı</TableHead>
              <TableHead style={{ color: headerColor }}>Stok Kodu / SKU</TableHead>
              <TableHead style={{ color: headerColor }}>Kategori</TableHead>
              <TableHead style={{ color: headerColor }}>Miktar</TableHead>
              <TableHead style={{ color: headerColor }}>Min. Stok</TableHead>
              <TableHead style={{ color: headerColor }}>Durum</TableHead>
              <TableHead className="text-right pr-6" style={{ color: headerColor }}>İşlemler</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-slate-600">
                  Ürün bulunamadı
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((it) => {
                const qty = it.stok ?? 0;
                const isLow = qty <= lowStockThreshold;
                const isCritical = qty < lowStockThreshold / 2;
                const minStock = it.minStock ?? 0;
                const isBelowMin = minStock > 0 && qty < minStock;
                const calibrationStatus = (it.calibrationStatus ?? '').toUpperCase();
                const isCalibrationOverdue = calibrationStatus === 'OVERDUE';

                return (
                  <TableRow
                    key={it.equipmentItemID}
                    className={[
                      isBelowMin ? 'bg-rose-50/70' : '',
                      isCalibrationOverdue ? 'ring-1 ring-amber-200' : '',
                    ]
                      .filter(Boolean)
                      .join(' ') || undefined}
                    title={
                      isBelowMin
                        ? 'Minimum stok değerinin altında'
                        : isCalibrationOverdue
                          ? 'Kalibrasyon gecikmiş'
                          : undefined
                    }
                  >
                    <TableCell className="text-slate-700 pl-6">
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-slate-900">{it.kalemTanim}</span>
                        <span className="text-sm text-slate-600">{it.tedarikci ?? '-'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-slate-600 font-semibold">{it.kalemNo}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{it.anaGrup ?? '-'}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={isBelowMin ? 'destructive' : 'outline'}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <span>Stok : {qty.toLocaleString('tr-TR')} adet</span>
                        <span className="text-slate-400">|</span>
                        <span>
                          Zimmet : {(it.assignedQuantity ?? 0).toLocaleString('tr-TR')}
                        </span>
                      </Badge>
                    </TableCell>
                    <TableCell className="text-slate-700">
                      {minStock > 0 ? (
                        <span className="font-semibold">
                          {minStock.toLocaleString('tr-TR')} adet
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        {isBelowMin ? (
                          <Badge variant="destructive">Min Altı</Badge>
                        ) : isCritical ? (
                          <Badge variant="secondary">Kritik</Badge>
                        ) : isLow ? (
                          <Badge variant="secondary">Az Stok</Badge>
                        ) : (
                          <Badge variant="default" className="bg-green-600">
                            Stokta Var
                          </Badge>
                        )}
                        {isCalibrationOverdue && (
                          <Badge
                            variant="destructive"
                            className="border-amber-300 bg-amber-100 text-amber-900"
                          >
                            Kalibrasyon Gecikmiş
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => onEdit(it)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => onDelete(it.equipmentItemID)}>
                          <Trash2 className="size-4 text-red-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>

  );
}

export default EquipmentListAllProduct;
