import React from 'react';
import { Upload, Download, Plus, Pencil, Copy, Trash2 } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Input } from '../ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import type { Product } from './types';

type LogisticsProductsProps = {
  products: Product[];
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
}) => (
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
            className="inventory-btn-outline"
            disabled={!selectedMachineProjectId}
          >
            <Upload size={16} /> Excel Yükle
          </Button>
          <Button className="inventory-btn-outline" onClick={onExportExcel}>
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
          <label>
          Ürün Adı
          <Input
          type="text"
          placeholder="Örn: Motor Parçası A"
          value={newProduct.name || ''}
          onChange={e => onNewProductChange({ ...newProduct, name: e.target.value })}
          />
          </label>
          <label>
          Hat Projesi
          <Select value={selectedLineProjectId} onValueChange={onLineProjectChange}>
          <SelectTrigger>
          <SelectValue placeholder={isProjectsLoading ? 'Projeler yükleniyor...' : 'Hat projesi seçin'} />
          </SelectTrigger>
          <SelectContent>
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
          </label>
          <label>
          Makine Projesi
          <Select value={selectedMachineProjectId} onValueChange={onMachineProjectChange}>
          <SelectTrigger>
          <SelectValue placeholder="Makine projesi seçin" />
          </SelectTrigger>
          <SelectContent>
          {machineProjects
          .filter((project) => {
          if (selectedLineProjectId) {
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
          </label>
          </div>
          {projectsError && (
          <div className="full-width text-xs text-red-600">{projectsError}</div>
          )}
          <div className="full-width grid gap-4 md:grid-cols-[2fr_1fr]">
          <label>
          Ölçüler (LxWxH mm)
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
          </label>
          <label>
          Ağırlık (kg)
          <Input
          type="number"
          value={newProduct.weight || ''}
          onChange={e => onNewProductChange({ ...newProduct, weight: Number(e.target.value) })}
          />
          </label>
          </div>
          </div>
        </CardContent>
      </Card>
    </div>

<div className="row-start-2 row-end-3 min-h-0">
      <div className="inventory-table-card inventory-scroll">
        <Table className="inventory-table">
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Ürün Adı</TableHead>
              <TableHead>Proje</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Ölçüler (mm)</TableHead>
              <TableHead>Ağırlık</TableHead>
              <TableHead>Durum</TableHead>
              <TableHead className="text-right pr-6">İşlemler</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="inventory-table-empty">
                  Henüz ürün yok.
                </TableCell>
              </TableRow>
            )}
            {products.map(p => (
              <TableRow key={p.id}>
                <TableCell className="pl-6">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: p.color }} />
                    <span className="inventory-table-title">{p.name}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="text-sm text-inventory-text-main">
                    {projectsById.get(p.projectId) ?? '-'}
                  </div>
                  <div className="text-xs text-inventory-text-muted">
                    Hat: {p.lineProjectId ? projectsById.get(p.lineProjectId) ?? '-' : '-'}
                  </div>
                </TableCell>
                <TableCell>{p.sku}</TableCell>
                <TableCell>
                  {p.dimensions.length}x{p.dimensions.width}x{p.dimensions.height} mm
                </TableCell>
                <TableCell>{p.weight} kg</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="bg-amber-100 text-amber-700 border-transparent">
                    Paketlenmedi
                  </Badge>
                </TableCell>
                <TableCell className="text-right pr-6">
                  <div className="inventory-table-actions justify-end">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-slate-500 hover:text-blue-600"
                      onClick={(e) => onStartEditing(p, e)}
                    >
                      <Pencil size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-slate-500 hover:text-indigo-600"
                      onClick={(e) => onCloneProduct(p, e)}
                    >
                      <Copy size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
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

export default LogisticsProducts;

