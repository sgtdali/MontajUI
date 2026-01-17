import React, { useMemo, useState } from 'react';
import { Box, Printer, Trash2, Truck, Search, Inbox, Scale, Weight, CheckCircle2, ClipboardList, Info } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Textarea } from '../ui/textarea';
import type { Crate, CrateStatus, Product, Container, Shipment } from './types';

type LogisticsPackagingProps = {
  products: Product[];
  crates: Crate[];
  lineProjects: Array<{ id: number; name: string }>;
  machineProjects: Array<{ id: number; name: string; parentProjectId?: number | null }>;
  isProjectsLoading: boolean;
  projectsError?: string | null;
  selectedLineProjectId: string;
  selectedMachineProjectId: string;
  onLineProjectChange: (projectId: string) => void;
  onMachineProjectChange: (projectId: string) => void;
  selectedProductIds: string[];
  onToggleProductSelection: (id: string) => void;
  onCreateCrate: (name: string, options?: { grossWeight?: number; packagingType?: string; description?: string }) => void;
  onUploadCratePhotos: (payload: {
    projectName: string;
    crateName: string;
    files: Array<{ fileName: string; base64Data: string }>;
  }) => Promise<void>;
  onDeleteCrate: (id: string, e?: React.MouseEvent) => void;
  containers: Container[];
  shipments: Shipment[];
  projectsById: Map<number, string>;
};

const crateStatusLabels: Record<CrateStatus, string> = {
  staged: 'Bekliyor',
  allocated: 'Sevkiyata Ayrıldı',
  loaded: 'Yüklendi',
};

const LogisticsPackaging: React.FC<LogisticsPackagingProps> = ({
  products,
  crates,
  selectedLineProjectId,
  selectedMachineProjectId,
  selectedProductIds,
  onToggleProductSelection,
  onCreateCrate,
  onDeleteCrate,
  containers,
  shipments,
  projectsById,
}) => {
  const [crateSearch, setCrateSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [isCreateDialogOpen, setCreateDialogOpen] = useState(false);
  const [crateName, setCrateName] = useState('');
  const [cratePackagingType, setCratePackagingType] = useState('Kasa');
  const [crateGrossWeight, setCrateGrossWeight] = useState('');
  const [crateDescription, setCrateDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedMachineId = Number(selectedMachineProjectId);
  const selectedLineId = Number(selectedLineProjectId);
  const hasSelection = (Number.isFinite(selectedMachineId) && selectedMachineId > 0) || (Number.isFinite(selectedLineId) && selectedLineId > 0);
  const hasMachineSelection = Number.isFinite(selectedMachineId) && selectedMachineId > 0;
  const hasLineSelection = Number.isFinite(selectedLineId) && selectedLineId > 0;

  const packedProductIds = useMemo(() => {
    const ids = new Set<string>();
    crates.forEach((crate) => {
      crate.contents.forEach((item) => ids.add(item.id));
    });
    return ids;
  }, [crates]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((product) => {
      if (packedProductIds.has(product.id)) return false;
      const matchesProject = hasMachineSelection
        ? product.projectId === selectedMachineId
        : hasLineSelection
          ? product.lineProjectId === selectedLineId
          : false;
      if (!matchesProject) return false;
      return !q || product.name.toLowerCase().includes(q);
    });
  }, [products, packedProductIds, hasMachineSelection, hasLineSelection, selectedMachineId, selectedLineId, productSearch]);

  const filteredCrates = useMemo(() => {
    const q = crateSearch.trim().toLowerCase();
    return crates.filter((crate) => {
      const lineId = crate.lineProjectId ?? crate.projectId;
      const matchesProject = (!hasLineSelection || String(lineId ?? '') === selectedLineProjectId) &&
        (!hasMachineSelection || String(crate.projectId) === selectedMachineProjectId);
      const matchesSearch = !q
        || crate.name.toLowerCase().includes(q)
        || crate.contents.some((item) => item.name.toLowerCase().includes(q));
      return matchesProject && matchesSearch;
    });
  }, [crates, selectedLineProjectId, selectedMachineProjectId, crateSearch, hasLineSelection, hasMachineSelection]);

  const stats = useMemo(() => {
    const totalRemaining = filteredProducts.length;
    const completedCrates = filteredCrates.length;
    const totalGross = filteredCrates.reduce((acc, c) => acc + (c.grossWeight || 0), 0);
    return { totalRemaining, completedCrates, totalGross };
  }, [filteredProducts, filteredCrates]);

  const handleCreateCrate = async () => {
    const trimmedName = crateName.trim();
    if (!trimmedName) return;
    setIsSubmitting(true);
    const options = {
      grossWeight: crateGrossWeight ? Number(crateGrossWeight) : undefined,
      packagingType: cratePackagingType,
      description: crateDescription.trim() || undefined,
    };
    try {
      onCreateCrate(trimmedName, options);
      setCrateName('');
      setCrateGrossWeight('');
      setCrateDescription('');
      setCratePackagingType('Kasa');
      setCreateDialogOpen(false);
    } catch (error) {
      console.error('Kasa kaydedilemedi', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const generateLabelHtml = (crate: Crate) => {
    const container = crate.containerId ? containers.find(c => c.id === crate.containerId) : null;
    const shipmentId = crate.shipmentId || container?.shipmentId;
    const shipment = shipmentId ? shipments.find(s => s.id === shipmentId) : null;
    const projectName = projectsById.get(crate.lineProjectId ?? crate.projectId ?? -1) || 'BİLİNMEYEN PROJE';
    const destination = shipment?.destination || 'SEVKİYAT BEKLİYOR';
    const netWeight = crate.contents.reduce((sum, p) => sum + p.weight, 0);
    const grossWeight = crate.grossWeight || netWeight || 0;

    return `
      <div class="label-page">
        <div class="label-container">
          <div class="top-row">
            <div class="brand">REPKON</div>
            <div class="label-title">KASA ETİKETİ</div>
          </div>
          <div class="project-banner">
            <div class="metric-label">PROJE ADI</div>
            <div class="project-name">${projectName}</div>
          </div>
          <div class="main-content">
            <div class="main-stats">
              <div class="metric-label">KASA NUMARASI</div>
              <div class="crate-number">${crate.name}</div>
              ${crate.description ? `<div class="crate-memo">"${crate.description}"</div>` : ''}
            </div>
            <div class="contents-section">
              <div class="metric-label">KASA İÇERİĞİ (${crate.contents.length} KALEM)</div>
              <div class="contents-grid">
                ${crate.contents.slice(0, 15).map(item => `
                  <div class="content-item">
                    <span class="item-name">${item.name}</span>
                    <span class="item-dim">${item.dimensions.length}x${item.dimensions.width}x${item.dimensions.height}</span>
                    <span class="item-weight">${item.weight} kg</span>
                  </div>
                `).join('')}
                ${crate.contents.length > 15 ? `<div class="more-items">...ve ${crate.contents.length - 15} kalem daha</div>` : ''}
              </div>
            </div>
          </div>
          <div class="info-grid">
            <div class="info-box">
              <div class="metric-label">AĞIRLIK (NET/BRÜT)</div>
              <div class="metric-value">${netWeight} / ${grossWeight} KG</div>
            </div>
            <div class="info-box border-sides">
              <div class="metric-label">ÖLÇÜLER (mm)</div>
              <div class="metric-value">${crate.dimensions.length}x${crate.dimensions.width}x${crate.dimensions.height}</div>
            </div>
            <div class="info-box">
              <div class="metric-label">PAKET TÜRÜ</div>
              <div class="metric-value">${crate.packagingType || 'KASA'}</div>
            </div>
          </div>
          <div class="footer">
            <div class="metric-label">VARIŞ NOKTASI / SEVKİYAT BİLGİSİ</div>
            <div class="destination-value">${destination}</div>
          </div>
        </div>
      </div>
    `;
  };

  const labelStyles = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap');
    @page { size: A4 landscape; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; background-color: #fff; font-family: 'Inter', sans-serif; -webkit-print-color-adjust: exact; }
    .label-page { height: 100vh; width: 100vw; display: flex; align-items: center; justify-content: center; page-break-after: always; padding: 40px; }
    .label-container { 
      width: 100%; height: 100%; border: 12px solid #000; display: flex; flex-direction: column; padding: 0; position: relative;
    }
    .metric-label { font-size: 14px; font-weight: 900; color: #666; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 4px; }
    .top-row { display: flex; justify-content: space-between; align-items: center; padding: 20px 40px; border-bottom: 2px solid #000; }
    .brand { font-size: 32px; font-weight: 900; letter-spacing: -1px; }
    .label-title { font-size: 24px; font-weight: 700; color: #000; }
    .project-banner { padding: 20px 40px; background: #f8fafc; border-bottom: 2px solid #000; }
    .project-name { font-size: 36px; font-weight: 900; color: #000; }
    .main-content { flex: 1; display: flex; padding: 20px 40px; gap: 40px; align-items: stretch; overflow: hidden; }
    .main-stats { flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; border-right: 1px dashed #ccc; padding-right: 40px; }
    .crate-number { font-size: 140px; font-weight: 900; line-height: 1; margin: 10px 0; letter-spacing: -5px; }
    .crate-memo { font-size: 16px; font-weight: 500; color: #444; line-height: 1.4; border-top: 1px dashed #ccc; padding-top: 15px; width: 100%; }
    
    .contents-section { flex: 1.2; display: flex; flex-direction: column; overflow: hidden; padding-left: 10px; }
    .contents-grid { display: flex; flex-direction: column; gap: 4px; margin-top: 10px; }
    .content-item { display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; color: #333; border-bottom: 1px solid #f0f0f0; padding: 2px 0; }
    .item-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 10px; }
    .item-dim { color: #888; width: 100px; text-align: right; font-family: monospace; }
    .item-weight { color: #000; width: 50px; text-align: right; }
    .more-items { font-size: 10px; color: #999; font-style: italic; margin-top: 5px; text-align: right; }

    .info-grid { display: grid; grid-template-cols: 1fr 1fr 1fr; border-top: 2px solid #000; border-bottom: 2px solid #000; }
    .info-box { padding: 15px 40px; text-align: center; }
    .border-sides { border-left: 2px solid #000; border-right: 2px solid #000; }
    .metric-value { font-size: 24px; font-weight: 900; color: #000; }
    
    .footer { padding: 15px 40px; background: #000; color: #fff; display: flex; justify-content: space-between; align-items: center; }
    .footer .metric-label { color: #888; margin-bottom: 0; }
    .destination-value { font-size: 24px; font-weight: 900; text-transform: uppercase; }
  `;

  const printCrateLabel = (crate: Crate) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const html = `<html><head><title>Kasa Etiketi - ${crate.name}</title><style>${labelStyles}</style></head><body onload="window.print(); window.close();">${generateLabelHtml(crate)}</body></html>`;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const printAllLabels = () => {
    if (filteredCrates.length === 0) {
      toast.error('Yazdırılacak kasa bulunamadı.');
      return;
    }
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const contentHtml = filteredCrates.map(crate => generateLabelHtml(crate)).join('');
    const html = `<html><head><title>Toplu Kasa Etiketleri</title><style>${labelStyles}</style></head><body onload="window.print(); window.close();">${contentHtml}</body></html>`;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 overflow-hidden">
      <header className="p-8 bg-white border-b border-slate-200 shadow-sm shrink-0">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">Paketleme İstasyonu</h2>
            <p className="text-slate-500 font-medium mt-1">
              {hasSelection ? "Proje ürünlerini seçin ve kasalama işlemini başlatın." : "Lütfen bir proje seçerek başlayın."}
            </p>
          </div>
          {hasSelection && (
            <div className="flex items-center gap-4">
              <Badge variant="secondary" className="bg-inventory-panel text-slate-700 px-4 py-1.5 rounded-xl font-bold border-transparent">
                {selectedProductIds.length} Ürün Seçildi
              </Badge>
              <Button
                variant="outline"
                className="inventory-btn-outline rounded-2xl h-12 px-6"
                onClick={printAllLabels}
                disabled={filteredCrates.length === 0}
              >
                <Printer className="mr-2 size-5" />
                Tüm Etiketleri Yazdır
              </Button>
              <Button
                className="inventory-btn-primary rounded-2xl h-12 px-6 shadow-xl shadow-inventory-primary/20"
                disabled={selectedProductIds.length === 0}
                onClick={() => setCreateDialogOpen(true)}
              >
                <Box className="mr-2 size-5" />
                Kasa Oluştur
              </Button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex items-center gap-4">
            <div className="p-3 bg-white rounded-xl shadow-sm text-slate-400">
              <ClipboardList size={20} />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Kalan Ürün</p>
              <p className="text-xl font-black text-slate-900">{stats.totalRemaining}</p>
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex items-center gap-4">
            <div className="p-3 bg-white rounded-xl shadow-sm text-amber-500">
              <Box size={20} />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Hazır Kasa</p>
              <p className="text-xl font-black text-slate-900">{stats.completedCrates}</p>
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex items-center gap-4">
            <div className="p-3 bg-white rounded-xl shadow-sm text-inventory-primary">
              <Scale size={20} />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Toplam Brüt (Kasa)</p>
              <p className="text-xl font-black text-slate-900">{stats.totalGross.toLocaleString()} kg</p>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-3 min-h-0">
        <section className="lg:col-span-2 flex flex-col min-h-0 bg-white border-r border-slate-100">
          <div className="p-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/30">
            <div className="flex items-center gap-4 flex-1">
              <div className="relative w-full max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 size-4" />
                <Input
                  placeholder="Ürünlerde ara..."
                  className="pl-10 h-10 bg-white border-slate-200 rounded-xl"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-auto inventory-scroll">
            <Table>
              <TableHeader className="bg-slate-50/50 sticky top-0 z-10">
                <TableRow className="hover:bg-transparent border-slate-100">
                  <TableHead className="w-[50px] pl-6"></TableHead>
                  <TableHead className="font-bold text-slate-900 py-4">Ürün Tanımı</TableHead>
                  <TableHead className="font-bold text-slate-900">Boyutlar</TableHead>
                  <TableHead className="font-bold text-slate-900">Ağırlık</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-64 text-center">
                      <div className="flex flex-col items-center gap-2 text-slate-300">
                        <Inbox size={48} strokeWidth={1} />
                        <p className="font-medium">Paketlenecek ürün bulunamadı.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProducts.map((product) => (
                    <TableRow
                      key={product.id}
                      className={`hover:bg-slate-50/50 transition-colors cursor-pointer border-slate-50 ${selectedProductIds.includes(product.id) ? 'bg-inventory-panel/40' : ''}`}
                      onClick={() => onToggleProductSelection(product.id)}
                    >
                      <TableCell className="pl-6" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={selectedProductIds.includes(product.id)}
                          onCheckedChange={() => onToggleProductSelection(product.id)}
                        />
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="font-bold text-slate-900 leading-tight">{product.name}</div>
                        <div className="text-[10px] text-slate-400 font-black uppercase mt-1 tracking-tighter">
                          {projectsById.get(product.projectId) || 'Bilinmeyen Ünite'}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-slate-500">
                        {product.dimensions.length}x{product.dimensions.width}x{product.dimensions.height}
                      </TableCell>
                      <TableCell className="text-sm font-black text-slate-700">
                        {product.weight} kg
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </section>

        <section className="flex flex-col min-h-0 bg-slate-50/50">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-black text-slate-900 flex items-center gap-2">
              <Box size={18} className="text-amber-500" />
              Hazır Kasalar
            </h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 size-3.5" />
              <Input
                placeholder="Kasalar..."
                className="pl-8 h-8 text-xs bg-white border-slate-200 rounded-lg w-32"
                value={crateSearch}
                onChange={(e) => setCrateSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="flex-1 overflow-auto p-6 inventory-scroll">
            <div className="grid grid-cols-1 gap-4">
              {filteredCrates.length === 0 ? (
                <div className="aspect-square flex flex-col items-center justify-center text-slate-300 border-2 border-dashed border-slate-200 rounded-[2.5rem]">
                  <Box size={48} strokeWidth={1} />
                  <p className="text-xs font-bold mt-2 uppercase tracking-widest text-slate-400">Kasa oluşturulmadı</p>
                </div>
              ) : (
                filteredCrates.map((crate) => {
                  const container = crate.containerId ? containers.find(c => c.id === crate.containerId) : null;
                  return (
                    <div
                      key={crate.id}
                      className="group bg-white rounded-[2rem] border border-slate-100 p-5 shadow-sm hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300 transform hover:-translate-y-1"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-start gap-4">
                          <div className="p-3 bg-slate-50 rounded-2xl text-slate-900 group-hover:bg-slate-900 group-hover:text-white transition-colors">
                            <Box size={20} />
                          </div>
                          <div>
                            <h4 className="font-black text-slate-900 flex items-center gap-2">
                              {crate.name}
                              <Badge variant="outline" className="h-5 text-[10px] font-black tracking-widest uppercase bg-slate-50 border-slate-100 text-slate-400">
                                {crate.packagingType || 'Kasa'}
                              </Badge>
                            </h4>
                            {crate.description && (
                              <p className="text-[10px] text-slate-500 mt-2 line-clamp-2 italic leading-relaxed">
                                "{crate.description.split(' ').slice(0, 15).join(' ')}{crate.description.split(' ').length > 15 ? '...' : ''}"
                              </p>
                            )}
                            <div className="flex gap-3 mt-1.5">
                              <div className="flex items-center gap-1">
                                <Scale size={12} className="text-slate-300" />
                                <span className="text-[11px] font-black text-slate-600">{crate.grossWeight || crate.contents.reduce((s, p) => s + p.weight, 0)} kg</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Info size={12} className="text-slate-300" />
                                <span className="text-[11px] font-bold text-slate-400 capitalize">{crateStatusLabels[crate.status]}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-10 rounded-xl text-slate-400 hover:text-inventory-primary hover:bg-slate-50"
                            onClick={() => printCrateLabel(crate)}
                            title="Etiket Yazdır"
                          >
                            <Printer size={18} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-10 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50/50"
                            onClick={(e) => onDeleteCrate(crate.id, e)}
                          >
                            <Trash2 size={18} />
                          </Button>
                        </div>
                      </div>
                      <div className="bg-slate-50/70 rounded-2xl p-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-2 overflow-hidden">
                            {crate.contents.slice(0, 3).map((_, i) => (
                              <div key={i} className="size-6 rounded-full bg-white border-2 border-slate-100 flex items-center justify-center">
                                <div className="size-2 rounded-full bg-slate-300" />
                              </div>
                            ))}
                          </div>
                          <span className="text-[11px] font-bold text-slate-500 pl-1">
                            {crate.contents.length} Kalem Ürün
                          </span>
                        </div>
                        {container && (
                          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-100/50 rounded-xl">
                            <Truck size={12} className="text-emerald-600" />
                            <span className="text-[10px] font-black text-emerald-700 font-mono">{container.containerNumber || container.name}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      </div>

      <AlertDialog open={isCreateDialogOpen} onOpenChange={setCreateDialogOpen}>
        <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl p-8 max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black text-slate-900">Kasa Tasarımı</AlertDialogTitle>
            <AlertDialogDescription className="font-medium text-slate-500">
              Seçtiğiniz {selectedProductIds.length} ürün için paketleme detaylarını tanımlayın.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-5 py-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Kasa İsmi / Seri No</Label>
              <Input
                value={crateName}
                onChange={(e) => setCrateName(e.target.value)}
                placeholder="Örn: 03/001"
                className="h-12 bg-slate-50 border-none rounded-2xl outline-none focus-visible:ring-inventory-primary"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Paketleme Türü</Label>
                <Select value={cratePackagingType} onValueChange={setCratePackagingType}>
                  <SelectTrigger className="h-12 bg-slate-50 border-none rounded-2xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Kasa">Kasa</SelectItem>
                    <SelectItem value="Sandık">Sandık</SelectItem>
                    <SelectItem value="Palet">Palet</SelectItem>
                    <SelectItem value="Folyo">Folyo</SelectItem>
                    <SelectItem value="Bağ">Bağ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Brüt Ağırlık (kg)</Label>
                <Input
                  type="number"
                  value={crateGrossWeight}
                  onChange={(e) => setCrateGrossWeight(e.target.value)}
                  placeholder="150"
                  className="h-12 bg-slate-50 border-none rounded-2xl"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">İçerik Notları</Label>
              <Textarea
                value={crateDescription}
                onChange={(e) => setCrateDescription(e.target.value)}
                placeholder="Özel talimatlar veya parça detayları..."
                className="min-h-[100px] bg-slate-50 border-none rounded-2xl resize-none"
              />
            </div>
          </div>
          <div className="flex gap-4 mt-8">
            <Button variant="ghost" onClick={() => setCreateDialogOpen(false)} className="flex-1 h-12 rounded-2xl font-black">Vazgeç</Button>
            <Button
              className="flex-[2] h-12 rounded-2xl font-black bg-slate-900 hover:bg-slate-800 text-white shadow-xl shadow-slate-900/20"
              disabled={!crateName.trim() || isSubmitting}
              onClick={handleCreateCrate}
            >
              {isSubmitting ? "Kaydediliyor..." : "Kasa Kaydı Oluştur"}
            </Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default LogisticsPackaging;
