import React, { useMemo, useState } from 'react';
import { Box, Container as ContainerIcon, Download, GripVertical, Plus, Search, Trash2, Truck, X, MapPin, Calendar, Layout } from 'lucide-react';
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
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog';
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
  onAddContainer: (
    type: '20ft' | '40ft' | 'Truck',
    shipmentId: number,
    options?: { containerNumber?: string; plannedLoadingDate?: string }
  ) => void;
  onDeleteContainer: (id: string) => void;
  onDragStart: (e: React.DragEvent, crateId: string) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDropOnContainer: (e: React.DragEvent, containerId: string) => void;
  onDropOnUnassigned: (e: React.DragEvent) => void;
  onUpdateShipmentStatus: (shipmentId: number, status: ShipmentStatus) => void;
  selectedLineProjectId: string;
  selectedMachineProjectId: string;
};

const statusLabels: Record<ShipmentStatus, string> = {
  planned: 'Planlama',
  'in-transit': 'Yolda',
  delivered: 'Teslim Edildi',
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
  selectedLineProjectId,
  selectedMachineProjectId,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ShipmentStatus | 'all'>('all');
  const [shipmentTypeFilter, setShipmentTypeFilter] = useState<ShipmentType | 'all'>('all');
  const [isAddContainerModalOpen, setAddContainerModalOpen] = useState(false);
  const [pendingContainerType, setPendingContainerType] = useState<'20ft' | '40ft' | 'Truck' | null>(null);
  const [containerNumber, setContainerNumber] = useState('');
  const [plannedLoadingDate, setPlannedLoadingDate] = useState('');
  const [dragOverId, setDragOverId] = useState<string | null>(null);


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
    const lineId = Number(selectedLineProjectId);
    const machineId = Number(selectedMachineProjectId);

    return shipments.filter((shipment) => {
      const matchesSearch = !q
        || shipment.name.toLowerCase().includes(q)
        || shipment.code.toLowerCase().includes(q)
        || shipment.destination.toLowerCase().includes(q)
        || (shipment.projectName ?? '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || shipment.status === statusFilter;
      const matchesType = shipmentTypeFilter === 'all' || shipment.shipmentType === shipmentTypeFilter;

      let matchesProject = true;
      if (lineId && lineId > 0) {
        matchesProject = shipment.projectId === lineId;
      }
      if (machineId && machineId > 0) {
        matchesProject = shipment.projectId === machineId;
      }

      return matchesSearch && matchesStatus && matchesType && matchesProject;
    });
  }, [shipments, searchTerm, statusFilter, shipmentTypeFilter, selectedLineProjectId, selectedMachineProjectId]);

  const clearSearch = () => setSearchTerm('');

  const handleOpenAddContainer = (type: '20ft' | '40ft' | 'Truck') => {
    setPendingContainerType(type);
    setContainerNumber('');
    setPlannedLoadingDate('');
    setAddContainerModalOpen(true);
  };

  const handleConfirmAddContainer = () => {
    if (!pendingContainerType) return;
    onAddContainer(pendingContainerType, selectedShipmentId, {
      containerNumber: containerNumber.trim() || undefined,
      plannedLoadingDate: plannedLoadingDate || undefined,
    });
    setAddContainerModalOpen(false);
  };

  return (
    <div className="flex h-full bg-slate-50 overflow-hidden">
      {/* 1. MASTER SIDEBAR: SEVKİYAT LİSTESİ */}
      <aside className="w-[350px] flex flex-col border-r border-slate-200 bg-white">
        <div className="p-6 border-b border-slate-100 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Sevkiyatlar</h2>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400" onClick={onOpenNewShipment}>
              <Plus size={18} />
            </Button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 transform text-slate-400" />
            <Input
              placeholder="Sevkiyat ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-10 bg-slate-50 border-transparent focus:bg-white transition-all shadow-none"
            />
          </div>

          <div className="flex gap-2">
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
              <SelectTrigger className="h-8 text-[11px] font-bold uppercase tracking-wider bg-slate-50 border-none shadow-none">
                <SelectValue placeholder="DURUM" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Hepsi</SelectItem>
                <SelectItem value="planned">Planlanan</SelectItem>
                <SelectItem value="in-transit">Yolda</SelectItem>
                <SelectItem value="delivered">Teslim</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" className="h-8 px-2 border-slate-200" onClick={onExportExcel}>
              <Download size={14} />
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 inventory-scroll">
          {filteredShipments.length === 0 ? (
            <div className="text-center py-12 text-slate-400 px-4">
              <Truck className="mx-auto size-12 opacity-10 mb-4" />
              <p className="text-sm font-medium">Bulunamadı</p>
            </div>
          ) : (
            filteredShipments.map((shipment) => {
              const isActive = String(shipment.id) === activeShipmentId;
              return (
                <div
                  key={shipment.id}
                  onClick={() => onShipmentChange(String(shipment.id))}
                  className={`relative p-4 rounded-2xl border transition-all cursor-pointer group ${isActive
                    ? 'bg-white border-inventory-primary shadow-lg shadow-inventory-primary/10 ring-1 ring-inventory-primary'
                    : 'bg-white border-slate-100 hover:border-slate-300 shadow-sm'
                    }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <Badge className={`${statusStyles[shipment.status]} text-[10px] font-black uppercase tracking-tighter px-1.5 h-5`}>
                      {statusLabels[shipment.status]}
                    </Badge>
                    <span className="text-[10px] font-mono text-slate-400 font-bold">{shipment.code}</span>
                  </div>
                  <h4 className={`font-bold text-sm mb-1 line-clamp-1 ${isActive ? 'text-inventory-primary' : 'text-slate-900 group-hover:text-inventory-primary'}`}>
                    {shipment.name}
                  </h4>
                  <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium tracking-tight">
                    <MapPin size={12} className="shrink-0" />
                    <span className="truncate">{shipment.destination}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* 2. DETAIL AREA: OPERATION DECK */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {hasShipment && selectedShipment ? (
          <>
            {/* DETAIL HEADER */}
            <header className="p-8 bg-white border-b border-slate-200 shadow-sm z-10">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-inventory-primary/5 rounded-2xl">
                    <Layout className="size-6 text-inventory-primary" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-2xl font-black text-slate-900">{selectedShipment.name}</h2>
                      <Badge variant="outline" className="font-mono text-xs">{selectedShipment.code}</Badge>
                    </div>
                    <p className="text-sm text-slate-500 font-medium flex items-center gap-1.5 mt-1">
                      Proje: <span className="font-bold text-slate-700">{selectedShipment.projectName || 'Genel'}</span>
                      • Varış: <span className="font-bold text-slate-700">{selectedShipment.destination}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {selectedShipment.status !== 'delivered' && (
                    <Button
                      className={`rounded-2xl h-12 px-6 font-bold shadow-lg transition-transform active:scale-95 ${selectedShipment.status === 'planned'
                        ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20'
                        : 'bg-green-600 hover:bg-green-700 text-white shadow-green-600/20'
                        }`}
                      onClick={() => {
                        const nextStatus: ShipmentStatus = selectedShipment.status === 'planned' ? 'in-transit' : 'delivered';
                        onUpdateShipmentStatus(selectedShipment.id, nextStatus);
                      }}
                    >
                      <Truck className="mr-2" />
                      {selectedShipment.status === 'planned' ? 'Sevkiyatı Başlat' : 'Teslim Et / Kapat'}
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                <div className="flex gap-2">
                  {Object.keys(CONTAINER_TYPES).map((type) => (
                    <Button
                      key={type}
                      variant="ghost"
                      onClick={() => handleOpenAddContainer(type as any)}
                      className="bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold text-xs rounded-xl h-9"
                    >
                      <Plus size={14} className="mr-1.5" /> {type} Ekle
                    </Button>
                  ))}
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Konteyner</p>
                    <p className="text-sm font-black text-slate-800">{filteredContainers.length}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Yüklenen Kasa</p>
                    <p className="text-sm font-black text-slate-800">{filteredCrates.length - unassignedCrates.length}</p>
                  </div>
                </div>
              </div>
            </header>

            {/* DETAIL OPERATION BOARD */}
            <div className="flex-1 flex flex-col p-8 overflow-hidden">
              {/* ATANMAMIŞ KASALAR PANEL (DOCK) */}
              <section
                className={`mb-8 p-6 rounded-[2rem] shadow-2xl transition-all overflow-hidden ${dragOverId === 'unassigned' ? 'bg-slate-800 ring-2 ring-amber-500' : 'bg-slate-900 shadow-slate-900/20'}`}
                onDragOver={(e) => {
                  onDragOver(e);
                  setDragOverId('unassigned');
                }}
                onDragLeave={() => setDragOverId(null)}
                onDrop={(e) => {
                  onDropOnUnassigned(e);
                  setDragOverId(null);
                }}
              >
                <div className="flex items-center justify-between mb-4 px-2">
                  <div className="flex items-center gap-3">
                    <div className="size-2 rounded-full bg-amber-500 animate-pulse" />
                    <h3 className="font-bold text-sm uppercase tracking-widest text-slate-300">Yükleme Bekleyen Kasalar</h3>
                  </div>
                  <Badge className="bg-white/10 text-white border-transparent font-black px-3 h-6">
                    {unassignedCrates.length} Ünite
                  </Badge>
                </div>

                <div className="flex gap-4 overflow-x-auto pb-2 inventory-scroll">
                  {unassignedCrates.length === 0 ? (
                    <div className="flex-1 py-8 text-center text-slate-500 text-sm font-medium italic border border-white/5 rounded-2xl dashed">
                      Tüm kasalar yüklendi veya atanmamış kasa yok.
                    </div>
                  ) : (
                    unassignedCrates.map((crate) => (
                      <div
                        key={crate.id}
                        draggable="true"
                        onDragStart={(e) => onDragStart(e, crate.id)}
                        className="shrink-0 w-56 p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-colors cursor-grab active:cursor-grabbing group"
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <GripVertical size={14} className="text-white/20 group-hover:text-white/50" />
                          <Box size={16} className="text-amber-500" />
                          <span className="font-bold text-sm truncate">{crate.name}</span>
                        </div>
                        <p className="text-[10px] text-white/40 font-bold uppercase ml-7">
                          {crate.dimensions.length}x{crate.dimensions.width} • {crate.contents.length} Parça
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </section>

              {/* KONTEYNERLER (GRİD) */}
              <section className="flex-1 overflow-x-auto pb-4 inventory-scroll">
                <div className="flex gap-8 h-full min-w-max px-2">
                  {filteredContainers.map((container) => {
                    const containerCrates = filteredCrates.filter((c) => c.containerId === container.id);
                    return (
                      <div
                        key={container.id}
                        className={`w-96 flex flex-col bg-white rounded-[2.5rem] border transition-all duration-200 shadow-xl relative overflow-hidden ${dragOverId === container.id ? 'border-inventory-primary ring-2 ring-inventory-primary/20 bg-slate-50' : 'border-slate-200/60 shadow-slate-200/40'}`}
                        onDragOver={(e) => {
                          onDragOver(e);
                          setDragOverId(container.id);
                        }}
                        onDragLeave={() => setDragOverId(null)}
                        onDrop={(e) => {
                          onDropOnContainer(e, container.id);
                          setDragOverId(null);
                        }}
                      >
                        <div className="p-6 border-b border-slate-50">
                          <div className="flex justify-between items-start mb-4">
                            <div className="p-3 bg-slate-900 rounded-2xl text-white">
                              <ContainerIcon size={24} />
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onDeleteContainer(container.id)}
                              className="size-10 rounded-xl text-slate-300 hover:text-red-500 hover:bg-red-50/50"
                            >
                              <Trash2 size={20} />
                            </Button>
                          </div>
                          <div>
                            <h3 className="text-xl font-black text-slate-900 mb-1">{container.name}</h3>
                            <div className="flex flex-wrap gap-2">
                              <Badge variant="outline" className="bg-slate-50 text-[10px] uppercase font-black border-slate-200 text-slate-500">
                                {container.type}
                              </Badge>
                              {container.containerNumber && (
                                <Badge variant="outline" className="bg-blue-50/30 text-[10px] font-mono border-blue-100 text-blue-600">
                                  {container.containerNumber}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex-1 p-6 bg-slate-50/30 space-y-3 overflow-y-auto custom-scrollbar">
                          {containerCrates.length === 0 ? (
                            <div className="h-48 flex flex-col items-center justify-center text-slate-300 border-2 border-dashed border-slate-100 rounded-[2rem]">
                              <p className="text-xs font-bold uppercase tracking-widest">Kasa Bırakın</p>
                            </div>
                          ) : (
                            containerCrates.map((crate) => (
                              <div
                                key={crate.id}
                                draggable="true"
                                onDragStart={(e) => onDragStart(e, crate.id)}
                                className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl shadow-sm cursor-grab active:cursor-grabbing hover:border-inventory-primary/40 transition-colors"
                              >
                                <div className="flex items-center gap-3">
                                  <Box size={16} className="text-green-600" />
                                  <span className="font-bold text-sm text-slate-800">{crate.name}</span>
                                </div>
                                <span className="text-[10px] font-black text-slate-400">{crate.contents.length} Ürün</span>
                              </div>
                            ))
                          )}
                        </div>

                        <div className="p-5 bg-white border-t border-slate-100 flex items-center justify-between">
                          <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Doluluk</span>
                            <span className="text-sm font-black text-slate-900">{containerCrates.length} Ünite</span>
                          </div>
                          {container.plannedLoadingDate && (
                            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 rounded-xl">
                              <Calendar size={12} className="text-amber-600" />
                              <span className="text-[10px] font-bold text-amber-700">{new Date(container.plannedLoadingDate).toLocaleDateString('tr-TR')}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-20 text-center bg-slate-50">
            <div className="size-24 rounded-[2rem] bg-white shadow-xl flex items-center justify-center mb-6">
              <Truck className="size-10 text-slate-200" />
            </div>
            <h3 className="text-2xl font-black text-slate-900 mb-2">Sevkiyat Planlama</h3>
            <p className="text-slate-500 max-w-sm font-medium">
              Konteyner ve yükleme işlemlerine başlamak için sol taraftaki listeden bir sevkiyat seçin.
            </p>
          </div>
        )}
      </main>

      {/* ADDKÖNTAINER MODAL */}
      <AlertDialog open={isAddContainerModalOpen} onOpenChange={setAddContainerModalOpen}>
        <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-black text-slate-900">Konteyner Kaydı</AlertDialogTitle>
            <AlertDialogDescription className="font-medium text-slate-500">
              {pendingContainerType} tipi taşıma birimi için detaylı verileri tanımlayın.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Konteyner Numarası</Label>
              <Input
                value={containerNumber}
                onChange={(e) => setContainerNumber(e.target.value)}
                placeholder="MAEU1234567"
                className="h-12 bg-slate-50 border-none rounded-2xl font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Yükleme Planı (ETD)</Label>
              <Input
                type="date"
                value={plannedLoadingDate}
                onChange={(e) => setPlannedLoadingDate(e.target.value)}
                className="h-12 bg-slate-50 border-none rounded-2xl"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-8">
            <Button variant="ghost" onClick={() => setAddContainerModalOpen(false)} className="flex-1 h-12 rounded-2xl font-bold">Vazgeç</Button>
            <Button className="flex-[2] h-12 rounded-2xl font-bold bg-slate-900 hover:bg-slate-800 text-white" onClick={handleConfirmAddContainer}>Kayıt Oluştur</Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default LogisticsShipmentsLoading;
