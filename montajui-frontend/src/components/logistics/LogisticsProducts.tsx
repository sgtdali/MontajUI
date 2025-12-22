import React from 'react';
import { Upload, Download, Plus, Pencil, Copy, Trash2 } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import type { Product } from './types';

type LogisticsProductsProps = {
  products: Product[];
  newProduct: Partial<Product>;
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
  <div className="space-y-6">
    <Card>
      <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <CardTitle className="text-lg">Add New Product</CardTitle>
          <CardDescription>Quick entry or Excel import.</CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <Input
            type="file"
            accept=".xlsx, .xls"
            ref={fileInputRef}
            className="hidden"
            onChange={onImportExcel}
          />
          <Button onClick={onTriggerFileUpload} className="bg-emerald-600 text-white hover:bg-emerald-700">
            <Upload size={16} /> Import Excel
          </Button>
          <Button variant="outline" onClick={onExportExcel}>
            <Download size={16} /> Export
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
          <div className="md:col-span-2 space-y-1">
            <Label>Product Name</Label>
            <Input
              type="text"
              placeholder="e.g. Engine Part A"
              value={newProduct.name || ''}
              onChange={e => onNewProductChange({ ...newProduct, name: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label>Dims (LxWxH mm)</Label>
            <div className="flex gap-1">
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
            <Label>Weight (kg)</Label>
            <Input
              type="number"
              value={newProduct.weight || ''}
              onChange={e => onNewProductChange({ ...newProduct, weight: Number(e.target.value) })}
            />
          </div>
          <Button onClick={onAddProduct} className="w-full">
            <Plus size={18} /> Add
          </Button>
        </div>
      </CardContent>
    </Card>

    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product Name</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Dimensions (mm)</TableHead>
              <TableHead>Weight</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-slate-400">
                  No products in inventory yet.
                </TableCell>
              </TableRow>
            )}
            {products.map(p => (
              <TableRow key={p.id}>
                <TableCell className="font-medium text-slate-800">
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: p.color }} />
                    {p.name}
                  </span>
                </TableCell>
                <TableCell className="text-slate-500">{p.sku}</TableCell>
                <TableCell className="text-slate-500">
                  {p.dimensions.length}x{p.dimensions.width}x{p.dimensions.height} mm
                </TableCell>
                <TableCell className="text-slate-500">{p.weight} kg</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="bg-amber-100 text-amber-700 border-transparent">
                    Unpacked
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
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
      </CardContent>
    </Card>
  </div>
);

export default LogisticsProducts;
