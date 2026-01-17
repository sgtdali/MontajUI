import React from 'react';
import { Save } from 'lucide-react';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import type { Product } from './types';

type LogisticsEditProductDialogProps = {
  editingProduct: Product | null;
  onChange: (next: Product) => void;
  onClose: () => void;
  onSave: () => void;
};

const LogisticsEditProductDialog: React.FC<LogisticsEditProductDialogProps> = ({
  editingProduct,
  onChange,
  onClose,
  onSave,
}) => (
  <Dialog open={Boolean(editingProduct)} onOpenChange={(open) => !open && onClose()}>
    {editingProduct && (
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl font-black text-slate-900">Ürün Düzenle</DialogTitle>
          <DialogDescription className="font-medium text-slate-500">
            Ürün detaylarını güncelleyerek kaydedin.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-4">
          <div className="space-y-1">
            <Label className="text-xs font-bold uppercase tracking-wider text-slate-500">Ürün Adı / Parça No</Label>
            <Input
              type="text"
              value={editingProduct.name}
              onChange={e => onChange({ ...editingProduct, name: e.target.value })}
              className="bg-slate-50 border-none h-11 rounded-xl"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-bold uppercase tracking-wider text-slate-500">Ölçüler (LxWxH mm)</Label>
            <div className="flex gap-2">
              <Input
                type="number"
                value={editingProduct.dimensions.length}
                onChange={e => onChange({
                  ...editingProduct,
                  dimensions: { ...editingProduct.dimensions, length: Number(e.target.value) },
                })}
                placeholder="L"
                className="bg-slate-50 border-none h-11 rounded-xl text-center"
              />
              <Input
                type="number"
                value={editingProduct.dimensions.width}
                onChange={e => onChange({
                  ...editingProduct,
                  dimensions: { ...editingProduct.dimensions, width: Number(e.target.value) },
                })}
                placeholder="W"
                className="bg-slate-50 border-none h-11 rounded-xl text-center"
              />
              <Input
                type="number"
                value={editingProduct.dimensions.height}
                onChange={e => onChange({
                  ...editingProduct,
                  dimensions: { ...editingProduct.dimensions, height: Number(e.target.value) },
                })}
                placeholder="H"
                className="bg-slate-50 border-none h-11 rounded-xl text-center"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-bold uppercase tracking-wider text-slate-500">Ağırlık (kg)</Label>
            <Input
              type="number"
              value={editingProduct.weight}
              onChange={e => onChange({ ...editingProduct, weight: Number(e.target.value) })}
              className="bg-slate-50 border-none h-11 rounded-xl"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-bold uppercase tracking-wider text-slate-500">Açıklama / Notlar</Label>
            <textarea
              className="flex min-h-[80px] w-full rounded-xl border-none bg-slate-50 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              value={editingProduct.description || ''}
              onChange={e => onChange({ ...editingProduct, description: e.target.value })}
              placeholder="Ürünle ilgili notlar..."
            />
          </div>

          <DialogFooter className="pt-4 flex gap-2">
            <Button variant="ghost" onClick={onClose} className="rounded-xl h-11 font-bold">
              Vazgeç
            </Button>
            <Button onClick={onSave} className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl h-11 font-bold px-8 shadow-lg shadow-slate-200">
              <Save size={16} className="mr-2" /> Değişiklikleri Kaydet
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    )}
  </Dialog>
);

export default LogisticsEditProductDialog;
