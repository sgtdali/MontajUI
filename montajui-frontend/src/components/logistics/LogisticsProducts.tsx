import React, { useMemo, useState } from 'react';
import { Upload, Download, Plus, Pencil, Copy, Trash2, Search, X } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Checkbox } from '../ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Weight as WeightIcon } from 'lucide-react';
import type { Crate, Product } from './types';

type LogisticsProductsProps = {
  products: Product[];
  crates: Crate[];
  newProduct: Partial<Product>;
  lineProjects: Array<{ id: number; name: string }>;
  machineProjects: Array<{ id: number; name: string; parentProjectId?: number | null }>;
  isProjectsLoading: boolean;
  projectsError?: string | null;
  selectedLineProjectId: string;
  selectedMachineProjectId: string;
  onLineProjectChange: (projectId: string) => void;
  onMachineProjectChange: (projectId: string) => void;
  projectsById: Map<number, string>;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onNewProductChange: (next: Partial<Product>) => void;
  onAddProduct: () => void;
  onImportExcel: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onExportExcel: () => void;
  onTriggerFileUpload: () => void;
  onStartEditing: (product: Product, e?: React.MouseEvent) => void;
  onCloneProduct: (product: Product, e?: React.MouseEvent) => void;
  onDeleteProduct: (id: string, e?: React.MouseEvent) => void;
  onDeleteMultipleProducts: (ids: string[]) => void;
  onCloneMultipleProducts: (ids: string[]) => void;
};

const LogisticsProducts: React.FC<LogisticsProductsProps> = ({
  products,
  crates,
  newProduct,
  selectedLineProjectId,
  selectedMachineProjectId,
  projectsById,
  fileInputRef,
  onNewProductChange,
  onAddProduct,
  onImportExcel,
  onExportExcel,
  onTriggerFileUpload,
  onStartEditing,
  onCloneProduct,
  onDeleteProduct,
  onDeleteMultipleProducts,
  onCloneMultipleProducts,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const crateNameByProductId = useMemo(() => {
    const map = new Map<string, string>();
    crates.forEach((crate) => {
      crate.contents.forEach((item) => {
        map.set(item.id, crate.name);
      });
    });
    return map;
  }, [crates]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const lineId = Number(selectedLineProjectId);
    const machineId = Number(selectedMachineProjectId);

    return products.filter((product) => {
      const matchesSearch = !q || product.name.toLowerCase().includes(q);
      const matchesLine = !lineId || product.lineProjectId === lineId;
      const matchesMachine = !machineId || product.projectId === machineId;
      return matchesSearch && matchesLine && matchesMachine;
    });
  }, [products, searchTerm, selectedLineProjectId, selectedMachineProjectId]);

  const clearSearch = () => setSearchTerm('');

  const activeMachineName = projectsById.get(Number(selectedMachineProjectId)) || projectsById.get(Number(selectedLineProjectId)) || "Seçilmedi";

  const { totalWeight, totalCount } = useMemo(() => {
    return {
      totalWeight: filteredProducts.reduce((sum, p) => sum + p.weight, 0),
      totalCount: filteredProducts.length
    };
  }, [filteredProducts]);

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredProducts.map(p => p.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  return (
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_1fr] gap-6">
      <div className="row-start-1 row-end-2 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-slate-900 text-2xl font-bold">Envanter Yönetimi</h2>
            <p className="text-sm text-inventory-text-muted mt-1">
              Aktif Proje: <span className="font-bold text-inventory-primary">{activeMachineName}</span>
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-3">
              <Input
                type="file"
                accept=".xlsx, .xls"
                ref={fileInputRef}
                className="hidden"
                onChange={onImportExcel}
              />
              <Button
                onClick={onTriggerFileUpload}
                variant="outline"
                className="inventory-btn-outline"
                disabled={!selectedMachineProjectId || selectedMachineProjectId === 'none'}
              >
                <Upload size={16} className="mr-2" /> Excel Yükle
              </Button>
              <Button variant="outline" className="inventory-btn-outline" onClick={onExportExcel}>
                <Download size={16} className="mr-2" /> Excel Çıkart
              </Button>
            </div>
            {filteredProducts.length > 0 && (
              <div className="flex items-center gap-4 px-3 py-1 bg-slate-900/5 rounded-lg border border-slate-200/50">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Toplam Kalem:</span>
                  <span className="text-xs font-bold text-slate-900">{totalCount}</span>
                </div>
                <div className="w-px h-3 bg-slate-200" />
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Toplam Ağırlık:</span>
                  <span className="text-xs font-bold text-inventory-primary">{totalWeight.toLocaleString()} kg</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <Card className="border-none shadow-sm bg-slate-50/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Hızlı Ürün Girişi</h3>
              <Button
                onClick={onAddProduct}
                className="inventory-btn-primary"
                disabled={!selectedMachineProjectId || selectedMachineProjectId === 'none'}
              >
                <Plus size={18} className="mr-2" /> Ürün Ekle
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3 space-y-1.5">
                <Label className="text-xs font-bold text-slate-600">Ürün Adı / Parça No</Label>
                <Input
                  placeholder="Örn: 200kw Ana Motor"
                  value={newProduct.name || ''}
                  onChange={e => onNewProductChange({ ...newProduct, name: e.target.value })}
                  className="bg-white h-9 text-xs"
                />
              </div>
              <div className="md:col-span-3 space-y-1.5">
                <Label className="text-xs font-bold text-slate-600">Ölçüler (LxWxH mm)</Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="L"
                    value={newProduct.dimensions?.length || ''}
                    onChange={e => onNewProductChange({
                      ...newProduct,
                      dimensions: { ...newProduct.dimensions!, length: Number(e.target.value) },
                    })}
                    className="bg-white px-2 text-center h-9 text-xs"
                  />
                  <Input
                    type="number"
                    placeholder="W"
                    value={newProduct.dimensions?.width || ''}
                    onChange={e => onNewProductChange({
                      ...newProduct,
                      dimensions: { ...newProduct.dimensions!, width: Number(e.target.value) },
                    })}
                    className="bg-white px-2 text-center h-9 text-xs"
                  />
                  <Input
                    type="number"
                    placeholder="H"
                    value={newProduct.dimensions?.height || ''}
                    onChange={e => onNewProductChange({
                      ...newProduct,
                      dimensions: { ...newProduct.dimensions!, height: Number(e.target.value) },
                    })}
                    className="bg-white px-2 text-center h-9 text-xs"
                  />
                </div>
              </div>
              <div className="md:col-span-2 space-y-1.5">
                <Label className="text-xs font-bold text-slate-600">Ağırlık (kg)</Label>
                <Input
                  type="number"
                  value={newProduct.weight || ''}
                  onChange={e => onNewProductChange({ ...newProduct, weight: Number(e.target.value) })}
                  className="bg-white h-9 text-xs"
                />
              </div>
              <div className="md:col-span-4 space-y-1.5">
                <Label className="text-xs font-bold text-slate-600">Açıklama / Notlar</Label>
                <Textarea
                  placeholder="Ek teknik detaylar veya notlar..."
                  value={newProduct.description || ''}
                  onChange={e => onNewProductChange({ ...newProduct, description: e.target.value })}
                  className="bg-white min-h-[36px] h-[36px] py-1 text-xs leading-normal"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="row-start-2 row-end-3 min-h-0 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 transform text-slate-400" />
            <Input
              placeholder="Envanter içinde ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-10 bg-white"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <div className="flex gap-2 items-center">
            {selectedIds.length > 0 && (
              <div className="flex gap-2 mr-4 border-r border-slate-200 pr-4 animate-in fade-in slide-in-from-left-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-[10px] font-bold text-red-600 hover:bg-red-50"
                  onClick={() => {
                    onDeleteMultipleProducts(selectedIds);
                    setSelectedIds([]);
                  }}
                >
                  <Trash2 size={12} className="mr-1.5" /> {selectedIds.length} Ürünü Sil
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-[10px] font-bold text-indigo-600 hover:bg-indigo-50"
                  onClick={() => {
                    onCloneMultipleProducts(selectedIds);
                    setSelectedIds([]);
                  }}
                >
                  <Copy size={12} className="mr-1.5" /> {selectedIds.length} Ürünü Kopyala
                </Button>
              </div>
            )}
            <Badge variant="outline" className="bg-slate-50 border-slate-200">
              Toplam: {filteredProducts.length} Kalem
            </Badge>
          </div>
        </div>

        <div className="flex-1 min-h-0 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
          <div className="overflow-auto flex-1 inventory-scroll">
            <Table>
              <TableHeader className="bg-slate-50/50 sticky top-0 z-10">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[50px] pl-6">
                    <Checkbox
                      checked={filteredProducts.length > 0 && selectedIds.length === filteredProducts.length}
                      onCheckedChange={toggleSelectAll}
                    />
                  </TableHead>
                  <TableHead className="w-[30%] font-bold text-slate-900">Ürün Tanımı</TableHead>
                  <TableHead className="font-bold text-slate-900">Ölçüler (mm)</TableHead>
                  <TableHead className="font-bold text-slate-900">Ağırlık</TableHead>
                  <TableHead className="font-bold text-slate-900">Notlar</TableHead>
                  <TableHead className="font-bold text-slate-900">Lojistik Durum</TableHead>
                  <TableHead className="text-right pr-6 font-bold text-slate-900">İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-64 text-center">
                      <div className="flex flex-col items-center gap-2 text-slate-400">
                        <Search size={40} strokeWidth={1.5} />
                        <p>{selectedMachineProjectId || selectedLineProjectId ? "Eşleşen ürün bulunamadı." : "Önce yukarıdan bir proje seçmelisiniz."}</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProducts.map(p => {
                    const isSelected = selectedIds.includes(p.id);
                    return (
                      <TableRow key={p.id} className={`hover:bg-slate-50/50 transition-colors border-slate-100 ${isSelected ? 'bg-inventory-panel/30 text-inventory-primary' : ''}`}>
                        <TableCell className="pl-6">
                          <Checkbox checked={isSelected} onCheckedChange={() => toggleSelectOne(p.id)} />
                        </TableCell>
                        <TableCell className="py-2">
                          <div className="font-bold text-slate-900 leading-tight">{p.name}</div>
                          <div className="text-[10px] text-slate-500 uppercase tracking-tighter mt-0.5">
                            {activeMachineName}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs font-mono text-slate-600 py-2">
                          {p.dimensions.length}x{p.dimensions.width}x{p.dimensions.height}
                        </TableCell>
                        <TableCell className="font-medium text-slate-700 py-2">{p.weight} kg</TableCell>
                        <TableCell className="text-[10px] text-slate-500 max-w-[150px] truncate py-2 italic">
                          {p.description || '-'}
                        </TableCell>
                        <TableCell className="py-2">
                          {crateNameByProductId.has(p.id) ? (
                            <div className="flex items-center gap-2">
                              <Badge className="bg-green-100 text-green-700 border-transparent font-bold text-[10px] px-1.5 h-4">
                                PAKETLENDİ
                              </Badge>
                              <span className="text-[9px] text-slate-400 font-bold uppercase truncate max-w-[80px]">
                                {crateNameByProductId.get(p.id)}
                              </span>
                            </div>
                          ) : (
                            <Badge variant="outline" className="text-amber-600 border-amber-200 text-[10px] font-bold px-1.5 h-4">
                              BEKLİYOR
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right pr-6 py-2">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-slate-400 hover:text-inventory-primary"
                              onClick={(e) => onStartEditing(p, e)}
                            >
                              <Pencil size={12} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-slate-400 hover:text-indigo-600"
                              onClick={(e) => onCloneProduct(p, e)}
                            >
                              <Copy size={12} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-slate-400 hover:text-red-600"
                              onClick={(e) => onDeleteProduct(p.id, e)}
                            >
                              <Trash2 size={12} />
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
      </div>
    </div>
  );
};

export default LogisticsProducts;
