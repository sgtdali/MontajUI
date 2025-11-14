// src/components/inventory/EquipmentListAllProduct.tsx
import { useMemo, useState } from 'react';
import type { EquipmentItem, TransactionRecord } from './EquipmentList'; // aynı tip tanımını kullanıyoruz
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

interface EquipmentListAllProductProps {
  items: EquipmentItem[];
  lowStockOnly: boolean;
  lowStockThreshold?: number;
  transactions: TransactionRecord[];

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
  transactions,
}: EquipmentListAllProductProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const fontFamily =
    'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", Segoe UI Symbol, "Noto Color Emoji"';
  const headerColor = 'hsl(var(--muted-foreground))';

  const categories = useMemo(() => {
    const set = new Set<string>(['all']);
    items.forEach((i) => i.anaGrup && set.add(i.anaGrup));
    return Array.from(set);
  }, [items]);

  const zimmetTotals = useMemo(() => {
    const map = new Map<number, number>();
    transactions.forEach((t) => {
      if (t.type === 'exit') {
        map.set(t.productId, (map.get(t.productId) ?? 0) + t.quantity);
      }
    });
    return map;
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((it) => {
      const matchesSearch =
        !q ||
        it.kalemTanim.toLowerCase().includes(q) ||
        it.kalemNo.toLowerCase().includes(q);
      const matchesCategory =
        categoryFilter === 'all' || (it.anaGrup ?? '') === categoryFilter;
      const matchesLowStock =
        !lowStockOnly || (it.stok ?? 0) <= lowStockThreshold;

      return matchesSearch && matchesCategory && matchesLowStock;
    });
  }, [items, searchTerm, categoryFilter, lowStockOnly, lowStockThreshold]);

  const clearSearch = () => setSearchTerm('');

  return (
    <div
      className="p-8 grid h-full min-h-0 grid-rows-[auto_1fr]"
      style={{ fontFamily }}
    >
      <div className="mb-8 row-start-1 row-end-2">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="mb-1 text-slate-900 text-xl font-bold">
              {lowStockOnly ? 'Low Stock Items' : 'All Products'}
            </h2>
            <p className="text-slate-600">
              {lowStockOnly ? 'Products that need reordering' : 'Manage your inventory items'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onImportCsv} disabled={isImporting}>
              {isImporting ? 'Importing...' : 'Import CSV'}
            </Button>
            <Button onClick={onAddNew}>
              <Plus className="mr-2 size-4" />
              Add Product
            </Button>
          </div>
        </div>

        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 transform text-slate-400" />
            <Input
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-10"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((c) => (
                <SelectItem key={c} value={c}>
                  {c === 'all' ? 'All Categories' : c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

       <div className="row-start-2 row-end-3 min-h-0 overflow-hidden rounded-lg border border-slate-200 bg-white inventory-scroll">
        <Table className="w-full">
          <TableHeader className="sticky top-0 z-10 bg-white">
            <TableRow style={{ color: headerColor }}>
              <TableHead className="w-[25%] min-w-[300px] pl-6" style={{ color: headerColor }}>Product Name</TableHead>
              <TableHead style={{ color: headerColor }}>SKU</TableHead>
              <TableHead style={{ color: headerColor }}>Category</TableHead>
              <TableHead style={{ color: headerColor }}>Quantity</TableHead>
              <TableHead style={{ color: headerColor }}>Status</TableHead>
              <TableHead className="text-right pr-6" style={{ color: headerColor }}>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-slate-600">
                  No products found
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((it) => {
                const qty = it.stok ?? 0;
                const isLow = qty <= lowStockThreshold;
                const isCritical = qty < lowStockThreshold / 2;

                return (
                  <TableRow key={it.equipmentItemID}>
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
                      <Badge variant="outline" className="flex flex-wrap items-center gap-2">
                        <span>Stok : {qty.toLocaleString('tr-TR')} adet</span>
                        <span className="text-slate-400">|</span>
                        <span>
                          Zimmet : {(zimmetTotals.get(it.equipmentItemID) ?? 0).toLocaleString('tr-TR')}
                        </span>
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {isCritical ? (
                        <Badge variant="destructive">Critical</Badge>
                      ) : isLow ? (
                        <Badge variant="secondary">Low Stock</Badge>
                      ) : (
                        <Badge variant="default" className="bg-green-600">
                          In Stock
                        </Badge>
                      )}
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
