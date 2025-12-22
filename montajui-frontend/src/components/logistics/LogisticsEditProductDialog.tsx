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
          <DialogTitle>Edit Product</DialogTitle>
          <DialogDescription>Update the product details before saving.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label>Product Name</Label>
            <Input
              type="text"
              value={editingProduct.name}
              onChange={e => onChange({ ...editingProduct, name: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label>SKU</Label>
            <Input
              type="text"
              value={editingProduct.sku}
              onChange={e => onChange({ ...editingProduct, sku: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label>Dimensions (mm)</Label>
            <div className="flex gap-2">
              <Input
                type="number"
                value={editingProduct.dimensions.length}
                onChange={e => onChange({
                  ...editingProduct,
                  dimensions: { ...editingProduct.dimensions, length: Number(e.target.value) },
                })}
                placeholder="L"
              />
              <Input
                type="number"
                value={editingProduct.dimensions.width}
                onChange={e => onChange({
                  ...editingProduct,
                  dimensions: { ...editingProduct.dimensions, width: Number(e.target.value) },
                })}
                placeholder="W"
              />
              <Input
                type="number"
                value={editingProduct.dimensions.height}
                onChange={e => onChange({
                  ...editingProduct,
                  dimensions: { ...editingProduct.dimensions, height: Number(e.target.value) },
                })}
                placeholder="H"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Weight (kg)</Label>
            <Input
              type="number"
              value={editingProduct.weight}
              onChange={e => onChange({ ...editingProduct, weight: Number(e.target.value) })}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={onSave}>
              <Save size={16} /> Save Changes
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    )}
  </Dialog>
);

export default LogisticsEditProductDialog;
