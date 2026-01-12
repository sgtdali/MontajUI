import React from 'react';
import { Box, Container as ContainerIcon, GripVertical, Plus, Trash2 } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import type { Container, Crate, Shipment } from './types';
import { CONTAINER_TYPES } from './constants';

type LogisticsContainersProps = {
  containers: Container[];
  crates: Crate[];
  shipments: Shipment[];
  activeShipmentId: string;
  onShipmentChange: (shipmentId: string) => void;
  onAddContainer: (type: '20ft' | '40ft' | 'Truck', shipmentId: number) => void;
  onDeleteContainer: (id: string) => void;
  onDragStart: (e: React.DragEvent, crateId: string) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDropOnContainer: (e: React.DragEvent, containerId: string) => void;
  onDropOnUnassigned: (e: React.DragEvent) => void;
};

const LogisticsContainers: React.FC<LogisticsContainersProps> = ({
  containers,
  crates,
  shipments,
  activeShipmentId,
  onShipmentChange,
  onAddContainer,
  onDeleteContainer,
  onDragStart,
  onDragOver,
  onDropOnContainer,
  onDropOnUnassigned,
}) => {
  const selectedShipmentId = Number(activeShipmentId);
  const filteredCrates = crates.filter((crate) => crate.shipmentId === selectedShipmentId);
  const unassignedCrates = filteredCrates.filter(c => !c.containerId);
  const filteredContainers = containers.filter((container) => container.shipmentId === selectedShipmentId);
  const hasShipment = Number.isFinite(selectedShipmentId) && selectedShipmentId > 0;

  return (
    <div className="p-8 space-y-6 h-full min-h-0">
      <div>
        <h2 className="text-slate-900 text-2xl font-bold">Konteyner Yükleme</h2>
      </div>

      <div className="inventory-view">
        <div className="inventory-view-header">
          <div>
            <h1>Sevkiyat Seç</h1>
            <p>Konteyner yükleme işlemleri seçilen sevkiyat için yapılır.</p>
          </div>
        </div>
        <div className="space-y-2 max-w-xl">
          <Label>Sevkiyat</Label>
          <Select value={activeShipmentId} onValueChange={onShipmentChange}>
            <SelectTrigger>
              <SelectValue placeholder="Sevkiyat seçin" />
            </SelectTrigger>
            <SelectContent>
              {shipments.map((shipment) => (
                <SelectItem key={shipment.id} value={String(shipment.id)}>
                  {shipment.name} ({shipment.projectName || '-'})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex h-full min-h-0 gap-6">
        <div
          className="inventory-view w-72 flex flex-col shrink-0"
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
              <div className="inventory-loading">Önce sevkiyat seçin.</div>
            )}
            {hasShipment && unassignedCrates.length === 0 && (
              <div className="inventory-loading">Atanmamış kasa yok.</div>
            )}
            {hasShipment && unassignedCrates.map(crate => (
              <div
                key={crate.id}
                draggable="true"
                onDragStart={(e) => onDragStart(e, crate.id)}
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

        <div className="flex-1 flex flex-col min-w-0 min-h-0 space-y-4">
          <div className="inventory-products-controls">
            {Object.keys(CONTAINER_TYPES).map(type => (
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

          <div className="flex-1 overflow-x-auto pb-4">
            <div className="flex gap-6 h-full min-w-max">
              {hasShipment && filteredContainers.map(container => {
                const containerCrates = filteredCrates.filter(c => c.containerId === container.id);
                return (
                  <div
                    key={container.id}
                    className="w-80 flex flex-col rounded-2xl border border-inventory-border-subtle bg-white shadow-sm"
                    onDragOver={onDragOver}
                    onDrop={(e) => onDropOnContainer(e, container.id)}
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
                        containerCrates.map(crate => (
                          <div
                            key={crate.id}
                            draggable="true"
                            onDragStart={(e) => onDragStart(e, crate.id)}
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
                  <p>Önce sevkiyat seçin.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LogisticsContainers;
