import React, { useMemo, useState } from 'react';
import { Box, Printer, Trash2, Truck, Search, Inbox, Scale, Weight, CheckCircle2, ClipboardList, Info } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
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

const crateStatusStyles: Record<CrateStatus, string> = {
  staged: 'bg-slate-100 text-slate-700 border-transparent',
  allocated: 'bg-amber-100 text-amber-700 border-transparent',
  loaded: 'bg-green-100 text-green-700 border-transparent',
};

const LogisticsPackaging: React.FC<LogisticsPackagingProps> = ({
  products,
  crates,
  selectedLineProjectId,
  selectedMachineProjectId,
  selectedProductIds,
  onToggleProductSelection,
  onCreateCrate,
  onUploadCratePhotos,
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

  // Filters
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

  // Stats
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

  const printCrateLabel = (crate: Crate) => {
    const shipment = crate.shipmentId ? shipments.find(s => s.id === crate.shipmentId) : null;
    const projectName = projectsById.get(crate.lineProjectId ?? crate.projectId ?? -1) || 'BİLİNMEYEN PROJE';
    const destination = shipment?.destination || 'SEVKİYAT BEKLİYOR';

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const html = `
      <html>
        <head>
          <title>Kasa Etiketi - ${crate.name}</title>
          <style>
            @page { size: A4 landscape; margin: 10mm; }
            body { font-family: 'Inter', sans-serif; display: flex; justify-content: center; align-items: center; min-height: 90vh; margin: 0; }
            .label-container { width: 90vw; max-width: 1000px; border: 4px solid #000; padding: 40px; text-align: center; }
            .project-header { font-size: 28px; font-weight: 800; text-transform: uppercase; border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 40px; }
            .crate-number { font-size: 140px; font-weight: 900; margin: 20px 0; }
            .metrics { display: grid; grid-template-cols: 1fr 1fr 1fr; gap: 20px; border-top: 1px solid #eee; border-bottom: 1px solid #eee; padding: 30px 0; margin: 40px 0; }
            .metric-label { font-size: 14px; font-weight: 700; color: #888; text-transform: uppercase; }
            .metric-value { font-size: 24px; font-weight: 800; }
            .destination { font-size: 42px; font-weight: 900; text-transform: uppercase; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <div class="label-container">
            <div class="project-header">${projectName}</div>
            <div class="metric-label">KASA NO</div>
            <div class="crate-number">${crate.name}</div>
            <div class="metrics">
              <div><div class="metric-label">AĞIRLIK</div><div class="metric-value">${crate.grossWeight || '?'} KG</div></div>
              <div><div class="metric-label">ÖLÇÜLER</div><div class="metric-value">${crate.dimensions.length}x${crate.dimensions.width}x${crate.dimensions.height}</div></div>
              <div><div class="metric-label">TÜR</div><div class="metric-value">${crate.packagingType || 'KASA'}</div></div>
            </div>
            <div class="metric-label">VARIŞ</div>
            <div class="destination">${destination}</div>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 overflow-hidden">
      {/* 1. HEADER SECTION */}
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

        {/* STATS ROW */}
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
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tamamlanan Kasa</p>
              <p className="text-xl font-black text-slate-900">{stats.completedCrates}</p>
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex items-center gap-4">
            <div className="p-3 bg-white rounded-xl shadow-sm text-emerald-500">
              <Weight size={20} />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Toplam Brüt (kg)</p>
              <p className="text-xl font-black text-slate-900">{stats.totalGross.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </header>

      {/* 2. MAIN CONTENT ZONE */}
      <div className="flex-1 flex min-h-0">
        {/* SOL PANEL: ÜRÜN ENVANTERİ */}
        <section className="flex-1 flex flex-col p-8 min-h-0">
          <div className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden flex flex-col flex-1">
            <div className="p-6 border-b border-slate-50 flex items-center justify-between gap-4">
              <h3 className="font-bold text-lg text-slate-900">Envanter Detayı</h3>
              <div className="relative w-72">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-300" />
                <Input
                  placeholder="Ürünlerde ara..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="pl-9 h-10 bg-slate-50 border-transparent rounded-xl focus:bg-white transition-all shadow-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-auto inventory-scroll">
              <Table>
                <TableHeader className="bg-slate-50/50 sticky top-0 z-10">
                  <TableRow className="hover:bg-transparent border-none">
                    <TableHead className="w-[60px] pl-6"></TableHead>
                    <TableHead className="text-[11px] font-black uppercase text-slate-400">Ürün Adı</TableHead>
                    <TableHead className="text-[11px] font-black uppercase text-slate-400">Boyutlar (mm)</TableHead>
                    <TableHead className="text-right text-[11px] font-black uppercase text-slate-400 pr-6">Ağırlık</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="h-64 text-center">
                        <div className="flex flex-col items-center justify-center text-slate-300">
                          <Inbox size={48} className="mb-4 opacity-10" />
                          <p className="text-sm font-bold uppercase tracking-widest">
                            {hasSelection ? "Ürün Bulanamadı" : "Önce Proje Seçin"}
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredProducts.map((product) => {
                      const isSelected = selectedProductIds.includes(product.id);
                      return (
                        <TableRow
                          key={product.id}
                          className={`group cursor-pointer transition-colors border-slate-50 ${isSelected ? 'bg-inventory-panel/40' : 'hover:bg-slate-50/80'}`}
                          onClick={() => onToggleProductSelection(product.id)}
                        >
                          <TableCell className="pl-6" onClick={(e) => e.stopPropagation()}>
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => onToggleProductSelection(product.id)}
                              className={`transition-all ${isSelected ? 'border-inventory-primary bg-inventory-primary' : 'border-slate-300 group-hover:border-slate-400'}`}
                            />
                          </TableCell>
                          <TableCell className="font-bold text-slate-800 text-sm">{product.name}</TableCell>
                          <TableCell className="font-mono text-[11px] text-slate-500">
                            {product.dimensions.length} <span className="text-slate-300">×</span> {product.dimensions.width} <span className="text-slate-300">×</span> {product.dimensions.height}
                          </TableCell>
                          <TableCell className="text-right font-black text-slate-900 pr-6">{product.weight} kg</TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </section>

        {/* SAĞ PANEL: MEVCUT KASALAR */}
        <section className="w-[450px] flex flex-col p-8 pl-0 min-h-0">
          <div className="flex flex-col flex-1 min-h-0 gap-6">
            <div className="flex items-center justify-between px-2">
              <h3 className="font-black text-xl text-slate-900 uppercase tracking-tighter">Mevcut Kasalar</h3>
              <div className="relative w-48">
                <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Kasa ara..."
                  value={crateSearch}
                  onChange={(e) => setCrateSearch(e.target.value)}
                  className="pl-8 h-8 text-xs bg-white border-slate-200 rounded-lg shadow-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 space-y-4 inventory-scroll">
              {filteredCrates.length === 0 ? (
                <div className="h-48 border-2 border-dashed border-slate-200 rounded-[2rem] flex flex-col items-center justify-center text-slate-300">
                  <Box size={32} className="mb-2 opacity-20" />
                  <p className="text-[10px] font-black uppercase tracking-widest">Kasa Bulunmamaktadır</p>
                </div>
              ) : (
                filteredCrates.map((crate) => {
                  const container = crate.containerId ? containers.find(c => c.id === crate.containerId) : null;
                  return (
                    <div
                      key={crate.id}
                      className="group bg-white rounded-3xl border border-slate-200/60 p-5 shadow-sm hover:shadow-xl hover:border-inventory-primary/20 transition-all relative overflow-hidden"
                    >
                      <div className="flex justify-between items-start mb-4 relative z-10">
                        <div className="flex items-center gap-3">
                          <div className={`p-3 rounded-2xl ${crate.status === 'loaded' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                            {crate.status === 'loaded' ? <Truck size={20} /> : <Box size={20} />}
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-900 text-lg leading-tight flex items-center gap-2">
                              {crate.name}
                              <Badge variant="outline" className="h-5 text-[10px] font-black tracking-widest uppercase bg-slate-50 border-slate-100 text-slate-400">
                                {crate.packagingType || 'Kasa'}
                              </Badge>
                            </h4>
                            <div className="flex gap-3 mt-1.5">
                              <div className="flex items-center gap-1">
                                <Scale size={12} className="text-slate-300" />
                                <span className="text-[11px] font-black text-slate-600">{crate.grossWeight || '?'} kg</span>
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

      {/* CREATE DIALOG */}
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
