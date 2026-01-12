import React, { useMemo, useState } from 'react';
import { Box, Container as ContainerIcon, Download, GripVertical, Plus, Search, Trash2, Truck, X } from 'lucide-react';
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
import { CONTAINER_TYPES } from './constants';
import type { Container, Crate, Shipment, ShipmentStatus, ShipmentType } from './types';

type LogisticsShipmentsLoadingProps = {
  shipments: Shipment[];
  crates: Crate[];
  containers: Container[];
  activeShipmentId: string;
  errorMessage?: string | null;
  onOpenNewShipment: () => void;
  onExportExcel: () => void;
  onShipmentChange: (shipmentId: string) => void;
  onAddContainer: (type: '20ft' | '40ft' | 'Truck', shipmentId: number) => void;
  onDeleteContainer: (id: string) => void;
  onDragStart: (e: React.DragEvent, crateId: string) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDropOnContainer: (e: React.DragEvent, containerId: string) => void;
  onDropOnUnassigned: (e: React.DragEvent) => void;
  onUpdateShipmentStatus: (shipmentId: number, status: ShipmentStatus) => void;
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

const LogisticsShipmentsLoading: React.FC<LogisticsShipmentsLoadingProps> = ({
  shipments,
  crates,
  containers,
  activeShipmentId,
  errorMessage,
  onOpenNewShipment,
  onExportExcel,
  onShipmentChange,
  onAddContainer,
  onDeleteContainer,
  onDragStart,
  onDragOver,
  onDropOnContainer,
  onDropOnUnassigned,
  onUpdateShipmentStatus,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ShipmentStatus | 'all'>('all');
  const [shipmentTypeFilter, setShipmentTypeFilter] = useState<ShipmentType | 'all'>('all');

  const selectedShipmentId = Number(activeShipmentId);
  const hasShipment = Number.isFinite(selectedShipmentId) && selectedShipmentId > 0;
  const selectedShipment = shipments.find((shipment) => shipment.id === selectedShipmentId);
  const selectedProjectId = selectedShipment?.projectId ?? null;
  const filteredCrates = hasShipment && selectedProjectId != null
    ? crates.filter((crate) => (crate.lineProjectId ?? crate.projectId) === selectedProjectId)
    : [];
  const unassignedCrates = filteredCrates.filter((crate) => !crate.containerId);
  const filteredContainers = containers.filter((container) => container.shipmentId === selectedShipmentId);

  const filteredShipments = useMemo(() => {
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
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_1fr_1fr] gap-6">
      <div className="row-start-1 row-end-2 flex items-center justify-between">
        <h2 className="text-slate-900 text-2xl font-bold">Sevkiyat ve Yükleme</h2>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="inventory-btn-outline"
            onClick={onExportExcel}
          >
            <Download size={16} /> Excel Çıkart
          </Button>
          <Button className="inventory-btn-primary" onClick={onOpenNewShipment}>
            <Plus size={16} /> Yeni Sevkiyat
          </Button>

          {hasShipment && selectedShipment && selectedShipment.status !== 'delivered' && (
            <Button
              className={selectedShipment.status === 'planned' ? 'bg-amber-600 hover:bg-amber-700 text-white' : 'bg-green-600 hover:bg-green-700 text-white'}
              onClick={() => {
                const nextStatus: ShipmentStatus = selectedShipment.status === 'planned' ? 'in-transit' : 'delivered';
                onUpdateShipmentStatus(selectedShipment.id, nextStatus);
              }}
            >
              <Truck className="size-4" />
              {selectedShipment.status === 'planned' ? 'Sevkiyatı Başlat (Yola Çıkar)' : 'Teslim Edildi Olarak İşaretle'}
            </Button>
          )}
        </div>
      </div>

      <section className="row-start-2 row-end-3 min-h-0 flex flex-col gap-4">

        {errorMessage && (
          <div className="inventory-banner error" role="alert">
            {errorMessage}
          </div>
        )}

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
                <Select
                  value={shipmentTypeFilter}
                  onValueChange={(value) => setShipmentTypeFilter(value as ShipmentType | 'all')}
                >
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
                <TableHead className="pl-6 w-[25%] min-w-[300px] text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">
                  Sevkiyat
                </TableHead>
                <TableHead className="text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">
                  Proje
                </TableHead>
                <TableHead className="text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">
                  Kod
                </TableHead>
                <TableHead className="text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">
                  Varış
                </TableHead>
                <TableHead className="text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">
                  Sevkiyat Tipi
                </TableHead>
                <TableHead className="text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">
                  Durum
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredShipments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-slate-600">
                    Sevkiyat bulunamadı.
                  </TableCell>
                </TableRow>
              ) : (
                filteredShipments.map((shipment) => {
                  const isSelected = shipment.id === selectedShipmentId;
                  return (
                    <TableRow
                      key={shipment.id}
                      onClick={() => onShipmentChange(String(shipment.id))}
                      className={`cursor-pointer ${isSelected ? 'bg-inventory-panel' : 'hover:bg-slate-50'}`}
                    >
                      <TableCell className="pl-6 w-[25%] min-w-[300px] text-sm text-slate-700">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{shipment.name}</span>
                          {isSelected && (
                            <Badge variant="secondary" className="bg-slate-100 text-slate-600 border-transparent">
                              Aktif
                            </Badge>
                          )}
                        </div>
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
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="row-start-3 row-end-4 min-h-0 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Konteyner Yükleme</h3>
            <p className="text-sm text-slate-600">Kasaları konteynerlere sürükleyip bırakın.</p>
          </div>
          <div className="flex items-center gap-3">
            {Object.keys(CONTAINER_TYPES).map((type) => (
              <Button
                key={type}
                variant="outline"
                onClick={() => onAddContainer(type as '20ft' | '40ft' | 'Truck', selectedShipmentId)}
                disabled={!hasShipment}
                className="inventory-btn-outline whitespace-nowrap"
              >
                <Plus size={16} />
                <span className="text-sm font-medium">Ekle {type}</span>
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-1 min-h-0 gap-6">
          <div
            className="inventory-view w-72 flex flex-col shrink-0 min-h-0"
            onDragOver={onDragOver}
            onDrop={onDropOnUnassigned}
          >
            <div className="inventory-view-header">
              <div>
                <h1>Atanmamış Kasalar</h1>
                <p>Sürükleyip konteynere bırakın.</p>
              </div>
              <Badge variant="secondary" className="bg-slate-100 text-slate-600 border-transparent">
                {hasShipment ? unassignedCrates.length : 0}
              </Badge>
            </div>
            <div className="flex-1 overflow-y-auto space-y-3 bg-inventory-panel/60 rounded-2xl p-3">
              {!hasShipment && (
                <div className="inventory-loading">Üstteki sevkiyatlardan birini seçin.</div>
              )}
              {hasShipment && filteredCrates.length === 0 && (
                <div className="inventory-loading">Seçilen sevkiyat için kasa yok.</div>
              )}
              {hasShipment && unassignedCrates.length === 0 && (
                <div className="inventory-loading">Atanmamış kasa yok.</div>
              )}
              {hasShipment && unassignedCrates.map((crate) => (
                <div
                  key={crate.id}
                  draggable="true"
                  onDragStart={(event) => onDragStart(event, crate.id)}
                  className="rounded-2xl border border-inventory-border-subtle bg-white p-3 cursor-move transition active:opacity-50 group"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <GripVertical size={16} className="text-slate-300 group-hover:text-slate-500" />
                    <div className="flex items-center gap-2 font-medium text-inventory-text-main">
                      <Box size={16} className="text-amber-600" />
                      {crate.name}
                    </div>
                  </div>
                  <div className="text-xs text-inventory-text-muted pl-6">
                    <div>Ölçüler: {crate.dimensions.length}x{crate.dimensions.width} mm</div>
                    <div>Ürün: {crate.contents.length}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 flex flex-col min-w-0 min-h-0">
            <div className="flex-1 overflow-x-auto pb-4">
              <div className="flex gap-6 h-full min-w-max">
                {hasShipment && filteredContainers.map((container) => {
                  const containerCrates = filteredCrates.filter((crate) => crate.containerId === container.id);
                  return (
                    <div
                      key={container.id}
                      className="w-80 flex flex-col rounded-2xl border border-inventory-border-subtle bg-white shadow-sm"
                      onDragOver={onDragOver}
                      onDrop={(event) => onDropOnContainer(event, container.id)}
                    >
                      <div className="flex flex-row items-center justify-between border-b border-inventory-border-subtle px-4 py-3">
                        <div>
                          <h3 className="font-semibold text-inventory-text-main">{container.name}</h3>
                          <p className="text-xs text-inventory-text-muted">
                            {container.type} - {container.maxWeight} kg
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <ContainerIcon className="text-slate-400" size={20} />
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onDeleteContainer(container.id)}
                            className="text-slate-400 hover:text-red-400"
                          >
                            <Trash2 size={18} />
                          </Button>
                        </div>
                      </div>

                      <div className="flex-1 p-4 bg-inventory-panel/60 space-y-2 overflow-y-auto custom-scrollbar">
                        {containerCrates.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-xs text-inventory-text-muted border-2 border-dashed border-inventory-border-subtle rounded-2xl opacity-70">
                            <p>Kasaları buraya bırakın</p>
                          </div>
                        ) : (
                          containerCrates.map((crate) => (
                            <div
                              key={crate.id}
                              draggable="true"
                              onDragStart={(event) => onDragStart(event, crate.id)}
                              className="flex flex-row items-center justify-between gap-2 rounded-xl border border-inventory-border-subtle bg-white px-3 py-2 text-sm cursor-move hover:border-inventory-primary/60"
                            >
                              <span className="font-medium text-inventory-text-main flex items-center gap-2">
                                <Box size={14} />
                                {crate.name}
                              </span>
                              <span className="text-inventory-text-muted text-xs">{crate.contents.length} Ürün</span>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="px-4 py-2 border-t border-inventory-border-subtle text-center text-xs text-inventory-text-muted">
                        {containerCrates.length} kasa yüklendi
                      </div>
                    </div>
                  );
                })}

                {hasShipment && filteredContainers.length === 0 && (
                  <div className="w-full h-64 flex flex-col items-center justify-center text-inventory-text-muted border-2 border-dashed border-inventory-border-subtle rounded-2xl bg-white">
                    <ContainerIcon size={48} className="mb-2 opacity-50" />
                    <p>Henüz konteyner yok. Ekleyerek başlayın.</p>
                  </div>
                )}
                {!hasShipment && (
                  <div className="w-full h-64 flex flex-col items-center justify-center text-inventory-text-muted border-2 border-dashed border-inventory-border-subtle rounded-2xl bg-white">
                    <ContainerIcon size={48} className="mb-2 opacity-50" />
                    <p>Üstteki sevkiyatlardan birini seçin.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LogisticsShipmentsLoading;
