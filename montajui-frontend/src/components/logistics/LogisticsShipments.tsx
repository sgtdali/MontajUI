import React, { useMemo, useState } from 'react';
import { Download, Plus, Search, X } from 'lucide-react';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table';
import type { Shipment, ShipmentStatus, ShipmentType } from './types';

type LogisticsShipmentsProps = {
  shipments: Shipment[];
  errorMessage?: string | null;
  onOpenNewShipment: () => void;
  onOpenAssignCrates: (shipment: Shipment) => void;
  onExportExcel: () => void;
};

const statusLabels: Record<ShipmentStatus, string> = {
  planned: 'Planned',
  'in-transit': 'In Transit',
  delivered: 'Delivered',
};

const statusStyles: Record<ShipmentStatus, string> = {
  planned: 'bg-amber-100 text-amber-700 border-transparent',
  'in-transit': 'bg-blue-100 text-blue-700 border-transparent',
  delivered: 'bg-emerald-100 text-emerald-700 border-transparent',
};

const shipmentTypeLabels: Record<ShipmentType, string> = {
  land: 'Kara',
  air: 'Hava',
  sea: 'Deniz',
};

const LogisticsShipments: React.FC<LogisticsShipmentsProps> = ({
  shipments,
  errorMessage,
  onOpenNewShipment,
  onOpenAssignCrates,
  onExportExcel,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ShipmentStatus | 'all'>('all');
  const [shipmentTypeFilter, setShipmentTypeFilter] = useState<ShipmentType | 'all'>('all');

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return shipments.filter((shipment) => {
      const matchesSearch = !q
        || shipment.name.toLowerCase().includes(q)
        || shipment.code.toLowerCase().includes(q)
        || shipment.destination.toLowerCase().includes(q)
        || (shipment.projectName ?? '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || shipment.status === statusFilter;
      const matchesType = shipmentTypeFilter === 'all' || shipment.shipmentType === shipmentTypeFilter;
      return matchesSearch && matchesStatus && matchesType;
    });
  }, [shipments, searchTerm, statusFilter, shipmentTypeFilter]);

  const clearSearch = () => setSearchTerm('');

  return (
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_1fr]">
      <div className="row-start-1 row-end-2 space-y-6 mb-8">
        <div className="flex items-center justify-between">
          <h2 className="text-slate-900 text-2xl font-bold">Tüm Sevkiyatlar</h2>
          <div className="flex items-center gap-3">
            <Button
              className="inventory-btn-outline bg-white text-inventory-text-main border-inventory-border-subtle"
              onClick={onExportExcel}
            >
              <Download size={16} /> Excel Çıkart
            </Button>
            <Button className="inventory-btn-primary" onClick={onOpenNewShipment}>
              <Plus size={16} /> Yeni Sevkiyat
            </Button>
          </div>
        </div>
        {errorMessage && (
          <div className="inventory-banner error" role="alert">
            {errorMessage}
          </div>
        )}
      </div>

      <div className="row-start-2 row-end-3 min-h-0 flex flex-col gap-4">
        <Card className="mb-2">
          <CardContent className="space-y-4 !pt-6">
            <div className="grid gap-4 md:grid-cols-4">
              <div className="space-y-1 md:col-span-2">
                <Label>Sevkiyat Ara</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 transform text-slate-400" />
                  <Input
                    placeholder="Sevkiyat ara..."
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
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
                <Label>Durum</Label>
                <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as ShipmentStatus | 'all')}>
                  <SelectTrigger>
                    <SelectValue placeholder="Durum" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tüm Durumlar</SelectItem>
                    <SelectItem value="planned">Planned</SelectItem>
                    <SelectItem value="in-transit">In Transit</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Sevkiyat Tipi</Label>
                <Select value={shipmentTypeFilter} onValueChange={(value) => setShipmentTypeFilter(value as ShipmentType | 'all')}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sevkiyat Tipi" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tüm Tipler</SelectItem>
                    <SelectItem value="land">Kara</SelectItem>
                    <SelectItem value="air">Hava</SelectItem>
                    <SelectItem value="sea">Deniz</SelectItem>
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
                <TableHead className="pl-6 w-[25%] min-w-[300px] text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">Sevkiyat</TableHead>
                <TableHead className="text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">Proje</TableHead>
                <TableHead className="text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">Kod</TableHead>
                <TableHead className="text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">Varış</TableHead>
                <TableHead className="text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">Sevkiyat Tipi</TableHead>
                <TableHead className="text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">Durum</TableHead>
                <TableHead className="text-right pr-6 text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">İşlemler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-slate-600">
                    Sevkiyat bulunamadı.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((shipment) => (
                  <TableRow key={shipment.id}>
                    <TableCell className="pl-6 w-[25%] min-w-[300px] text-sm text-slate-700">
                      <div className="font-semibold text-slate-900">{shipment.name}</div>
                      <span className="text-sm text-slate-600">{shipment.code}</span>
                    </TableCell>
                    <TableCell className="text-sm text-slate-700">{shipment.projectName || '-'}</TableCell>
                    <TableCell className="text-sm text-slate-700">{shipment.code}</TableCell>
                    <TableCell className="text-sm text-slate-700">{shipment.destination}</TableCell>
                    <TableCell className="text-sm text-slate-700">{shipmentTypeLabels[shipment.shipmentType]}</TableCell>
                    <TableCell className="text-sm text-slate-700">
                      <Badge variant="secondary" className={`${statusStyles[shipment.status]} font-semibold`}>
                        {statusLabels[shipment.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right pr-6 text-sm text-slate-700">
                      <Button variant="ghost" size="sm" onClick={() => onOpenAssignCrates(shipment)}>
                        Kasa Ata
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
};

export default LogisticsShipments;
