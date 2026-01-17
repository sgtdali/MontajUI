import React, { useMemo } from 'react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Badge } from '../ui/badge';
import type { Shipment, ShipmentStatus, ShipmentType } from './types';

type LogisticsShipmentDialogProps = {
  isOpen: boolean;
  shipment: Omit<Shipment, 'id'>;
  projects: Array<{ id: number; name: string }>;
  isLoadingProjects: boolean;
  projectsError?: string | null;
  onChange: (next: Omit<Shipment, 'id'>) => void;
  onSave: () => void;
  onClose: () => void;
  isProjectFixed?: boolean;
};

const LogisticsShipmentDialog: React.FC<LogisticsShipmentDialogProps> = ({
  isOpen,
  shipment,
  projects,
  isLoadingProjects,
  projectsError,
  onChange,
  onSave,
  onClose,
  isProjectFixed,
}) => {
  const canSave = Boolean(
    shipment.name.trim()
    && shipment.destination.trim()
    && shipment.projectId != null,
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    onSave();
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Yeni Sevkiyat Ekle</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-2 md:col-span-2">
              <Label className="text-slate-500 font-bold uppercase text-[10px] tracking-widest">Bağlı Olduğu Proje</Label>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold flex items-center justify-between">
                <span>{shipment.projectName || 'GENEL PROJE'}</span>
                <Badge variant="outline" className="bg-white border-slate-200 text-inventory-primary font-black uppercase text-[10px] tracking-widest">
                  KİLİTLİ
                </Badge>
              </div>
              <p className="text-[10px] text-slate-400 font-medium italic mt-1">
                * Sevkiyat, Sidebar'da seçilen aktif projeye otomatik olarak atanmıştır.
              </p>
            </div>
            <div className="grid gap-2">
              <Label>Sevkiyat Adı</Label>
              <Input
                value={shipment.name}
                onChange={(event) => onChange({ ...shipment, name: event.target.value })}
                placeholder="Sevkiyat adı"
              />
            </div>
            <div className="grid gap-2">
              <Label>Sevkiyat Kodu</Label>
              <Input
                value={shipment.code}
                onChange={(event) => onChange({ ...shipment, code: event.target.value })}
                placeholder="SHP-001"
              />
            </div>
            <div className="grid gap-2">
              <Label>Varış Noktası</Label>
              <Input
                value={shipment.destination}
                onChange={(event) => onChange({ ...shipment, destination: event.target.value })}
                placeholder="Varış noktası"
              />
            </div>
            <div className="grid gap-2">
              <Label>Durum</Label>
              <Select
                value={shipment.status}
                onValueChange={(value) => onChange({ ...shipment, status: value as ShipmentStatus })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Durum" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="planned">Planned</SelectItem>
                  <SelectItem value="in-transit">In Transit</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Sevkiyat Tipi</Label>
              <Select
                value={shipment.shipmentType}
                onValueChange={(value) =>
                  onChange({ ...shipment, shipmentType: value as ShipmentType })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sevkiyat tipi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="land">Kara</SelectItem>
                  <SelectItem value="air">Hava</SelectItem>
                  <SelectItem value="sea">Deniz</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Vazgeç
            </Button>
            <Button type="submit" disabled={!canSave}>
              Kaydet
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default LogisticsShipmentDialog;
