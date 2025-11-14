import { useEffect, useState } from 'react';
import type { FC } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { code: string; description?: string }) => void;
  initialData?: { code: string; description?: string };
  title?: string;
  submitLabel?: string;
  isSaving?: boolean;
}

const emptyForm = {
  code: '',
  description: '',
};

const EquipmentListLocationDialog: FC<Props> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  title = 'Yeni Lokasyon Ekle',
  submitLabel = 'Ekle',
  isSaving = false,
}) => {
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (isOpen) {
      setForm({
        code: initialData?.code ?? '',
        description: initialData?.description ?? '',
      });
    }
  }, [isOpen, initialData]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    onSave({
      code: form.code.trim(),
      description: form.description.trim() || undefined,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader className="space-y-1">
          <DialogTitle>Yeni Lokasyon Ekle</DialogTitle>
          <p className="text-sm text-slate-600">Lokasyon bilgilerini girin</p>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="location-code">Lokasyon Kodu *</Label>
            <Input
              id="location-code"
              placeholder="RAF-A1"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="location-description">Açıklama</Label>
            <Input
              id="location-description"
              placeholder="A Rafı 1. Göz"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" type="button" onClick={onClose} disabled={isSaving}>
              İptal
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? 'Kaydediliyor...' : 'Ekle'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EquipmentListLocationDialog;
