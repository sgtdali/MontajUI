import React, { useMemo, useState } from 'react';
import { Upload, Download, Plus, Pencil, Copy, Trash2, Search, X } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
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
};

const LogisticsProducts: React.FC<LogisticsProductsProps> = ({
  products,
  crates,
  newProduct,
  lineProjects,
  machineProjects,
  isProjectsLoading,
  projectsError,
  selectedLineProjectId,
  selectedMachineProjectId,
  onLineProjectChange,
  onMachineProjectChange,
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
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [lineFilter, setLineFilter] = useState('all');
  const [machineFilter, setMachineFilter] = useState('all');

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
    return products.filter((product) => {
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q);
      const matchesLine =
        lineFilter === 'all' ||
        String(product.lineProjectId ?? '') === lineFilter;
      const matchesMachine =
        machineFilter === 'all' || String(product.projectId) === machineFilter;
      return matchesSearch && matchesLine && matchesMachine;
    });
  }, [products, searchTerm, lineFilter, machineFilter]);

  const clearSearch = () => setSearchTerm('');

  const filteredMachineProjects = machineProjects.filter((project) => {
    if (lineFilter !== 'all') {
      return String(project.parentProjectId ?? '') === lineFilter;
    }
    return true;
  });

  return (
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_1fr]">
      <div className="row-start-1 row-end-2 space-y-6 mb-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-slate-900 text-2xl font-bold">Tüm Ürünler</h2>
          <div className="inventory-products-actions">
            <Input
              type="file"
              accept=".xlsx, .xls"
              ref={fileInputRef}
              className="inventory-file-input"
              onChange={onImportExcel}
            />
            <Button
              onClick={onTriggerFileUpload}
              variant="outline"
              className="inventory-btn-outline"
              disabled={!selectedMachineProjectId}
            >
              <Upload size={16} /> Excel Yükle
            </Button>
            <Button variant="outline" className="inventory-btn-outline" onClick={onExportExcel}>
              <Download size={16} /> Excel Çıkart
            </Button>
          </div>
        </div>

        <Card className="mb-2">
          <CardContent className="space-y-4 !pt-6">
            <div className="inventory-view-header">
              <div>
                <h1>Yeni Ürün</h1>
              </div>
              <div className="inventory-products-actions">
                <Button
                  onClick={onAddProduct}
                  className="inventory-btn-primary"
                  disabled={!selectedMachineProjectId}
                >
                  <Plus size={18} /> Ürün Ekle
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="full-width grid gap-4 md:grid-cols-3">
                <div className="space-y-1">
                  <Label>Ürün Adı</Label>
                  <Input
                    type="text"
                    placeholder="Örn: Motor Parçası A"
                    value={newProduct.name || ''}
                    onChange={e => onNewProductChange({ ...newProduct, name: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Hat Projesi</Label>
                  <Select value={selectedLineProjectId} onValueChange={onLineProjectChange}>
                    <SelectTrigger>
                      <SelectValue placeholder={isProjectsLoading ? 'Projeler yükleniyor...' : 'Hat projesi seçin'} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Hat projesi yok</SelectItem>
                      {lineProjects
                        .slice()
                        .sort((a, b) => a.name.localeCompare(b.name, 'tr-TR'))
                        .map((project) => (
                          <SelectItem key={project.id} value={String(project.id)}>
                            {project.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Makine Projesi</Label>
                  <Select value={selectedMachineProjectId} onValueChange={onMachineProjectChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Makine projesi seçin" />
                    </SelectTrigger>
                    <SelectContent>
                      {machineProjects
                        .filter((project) => {
                          if (selectedLineProjectId && selectedLineProjectId !== 'none') {
                            return String(project.parentProjectId ?? '') === selectedLineProjectId;
                          }
                          return project.parentProjectId == null;
                        })
                        .sort((a, b) => a.name.localeCompare(b.name, 'tr-TR'))
                        .map((project) => (
                          <SelectItem key={project.id} value={String(project.id)}>
                            {project.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {projectsError && (
                <div className="full-width text-xs text-red-600">{projectsError}</div>
              )}
              <div className="full-width grid gap-4 md:grid-cols-[2fr_1fr]">
                <div className="space-y-1">
                  <Label>Ölçüler (LxWxH mm)</Label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      placeholder="L"
                      value={newProduct.dimensions?.length || ''}
                      onChange={e => onNewProductChange({
                        ...newProduct,
                        dimensions: { ...newProduct.dimensions!, length: Number(e.target.value) },
                      })}
                    />
                    <Input
                      type="number"
                      placeholder="W"
                      value={newProduct.dimensions?.width || ''}
                      onChange={e => onNewProductChange({
                        ...newProduct,
                        dimensions: { ...newProduct.dimensions!, width: Number(e.target.value) },
                      })}
                    />
                    <Input
                      type="number"
                      placeholder="H"
                      value={newProduct.dimensions?.height || ''}
                      onChange={e => onNewProductChange({
                        ...newProduct,
                        dimensions: { ...newProduct.dimensions!, height: Number(e.target.value) },
                      })}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Ağırlık (kg)</Label>
                  <Input
                    type="number"
                    value={newProduct.weight || ''}
                    onChange={e => onNewProductChange({ ...newProduct, weight: Number(e.target.value) })}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="row-start-2 row-end-3 min-h-0 flex flex-col gap-4">
        <Card className="mb-2">
          <CardContent className="space-y-4 !pt-6">
            <div className="grid gap-4 md:grid-cols-4">
              <div className="space-y-1 md:col-span-2">
                <Label>Ürün Ara</Label>
                <div className="relative">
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
              </div>
              <div className="space-y-1">
                <Label>Hat Projesi</Label>
                <Select value={lineFilter} onValueChange={setLineFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Hat projesi seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tüm Hatlar</SelectItem>
                    {lineProjects
                      .slice()
                      .sort((a, b) => a.name.localeCompare(b.name, 'tr-TR'))
                      .map((project) => (
                        <SelectItem key={project.id} value={String(project.id)}>
                          {project.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Makine Projesi</Label>
                <Select value={machineFilter} onValueChange={setMachineFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Makine projesi seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tüm Makineler</SelectItem>
                    {filteredMachineProjects
                      .slice()
                      .sort((a, b) => a.name.localeCompare(b.name, 'tr-TR'))
                      .map((project) => (
                        <SelectItem key={project.id} value={String(project.id)}>
                          {project.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-slate-200 bg-white inventory-scroll">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6 w-[25%] min-w-[300px] text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">Ürün Adı</TableHead>
                <TableHead className="text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">Proje</TableHead>
                <TableHead className="text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">Ölçüler (mm)</TableHead>
                <TableHead className="text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">Ağırlık</TableHead>
                <TableHead className="text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">Durum</TableHead>
                <TableHead className="text-right pr-6 text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">İşlemler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-slate-600">
                    Henüz Ürün yok.
                  </TableCell>
                </TableRow>
              )}
              {filteredProducts.map(p => (
                <TableRow key={p.id}>
                  <TableCell className="pl-6 w-[25%] min-w-[300px] text-sm text-slate-700">
                    <div className="font-semibold text-slate-900">{p.name}</div>
                  </TableCell>
                  <TableCell className="text-sm text-slate-700">
                    <div className="text-sm text-slate-700">
                      {projectsById.get(p.projectId) ?? '-'}
                    </div>
                    <div className="text-sm text-slate-600">
                      Hat: {p.lineProjectId ? projectsById.get(p.lineProjectId) ?? '-' : '-'}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-slate-700">
                    {p.dimensions.length}x{p.dimensions.width}x{p.dimensions.height} mm
                  </TableCell>
                  <TableCell className="text-sm text-slate-700">{p.weight} kg</TableCell>
                  <TableCell className="text-sm text-slate-700">
                    {crateNameByProductId.has(p.id) ? (
                      <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 border-transparent font-semibold">
                        Paketlendi / {crateNameByProductId.get(p.id)}
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="bg-amber-100 text-amber-700 border-transparent font-semibold">
                        Paketlenmedi
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right pr-6 text-sm text-slate-700">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-slate-500 hover:text-blue-600"
                        onClick={(e) => onStartEditing(p, e)}
                      >
                        <Pencil size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-slate-500 hover:text-indigo-600"
                        onClick={(e) => onCloneProduct(p, e)}
                      >
                        <Copy size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-slate-500 hover:text-red-600"
                        onClick={(e) => onDeleteProduct(p.id, e)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>

  );
};

export default LogisticsProducts;

