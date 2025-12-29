import React, { useMemo, useState } from 'react';
import { Box, Printer, Trash2 } from 'lucide-react';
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
import type { Crate, CrateStatus, Product } from './types';
import { bridge } from '../../api/bridge';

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
  onCreateCrate: (name: string) => void;
  onUploadCratePhotos: (payload: {
    projectName: string;
    crateName: string;
    files: Array<{ fileName: string; base64Data: string }>;
  }) => Promise<void>;
  onDeleteCrate: (id: string, e?: React.MouseEvent) => void;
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
  lineProjects,
  machineProjects,
  isProjectsLoading,
  projectsError,
  selectedLineProjectId,
  selectedMachineProjectId,
  onLineProjectChange,
  onMachineProjectChange,
  selectedProductIds,
  onToggleProductSelection,
  onCreateCrate,
  onUploadCratePhotos,
  onDeleteCrate,
}) => {
  const [crateSearch, setCrateSearch] = useState('');
  const [crateLineFilter, setCrateLineFilter] = useState('all');
  const [crateMachineFilter, setCrateMachineFilter] = useState('all');
  const [isCreateDialogOpen, setCreateDialogOpen] = useState(false);
  const [crateName, setCrateName] = useState('');
  const [cratePhotos, setCratePhotos] = useState<File[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedMachineId = Number(selectedMachineProjectId);
  const selectedLineId = Number(selectedLineProjectId);
  const hasMachineSelection = Number.isFinite(selectedMachineId) && selectedMachineId > 0;
  const hasLineSelection = Number.isFinite(selectedLineId) && selectedLineId > 0;

  const packedProductIds = useMemo(() => {
    const ids = new Set<string>();
    crates.forEach((crate) => {
      crate.contents.forEach((item) => ids.add(item.id));
    });
    return ids;
  }, [crates]);

  const filteredProducts = products.filter((product) => {
    if (packedProductIds.has(product.id)) {
      return false;
    }
    if (hasMachineSelection) {
      return product.projectId === selectedMachineId;
    }
    if (hasLineSelection) {
      return product.lineProjectId === selectedLineId;
    }
    return false;
  });

  const filteredMachineProjects = machineProjects.filter((project) => {
    if (crateLineFilter !== 'all') {
      return String(project.parentProjectId ?? '') === crateLineFilter;
    }
    return true;
  });

  const filteredCrates = useMemo(() => {
    const q = crateSearch.trim().toLowerCase();
    return crates.filter((crate) => {
      const lineId = crate.lineProjectId ?? crate.projectId;
      const matchesLine = crateLineFilter === 'all' || String(lineId ?? '') === crateLineFilter;
      const matchesMachine = crateMachineFilter === 'all' || String(crate.projectId) === crateMachineFilter;
      const matchesSearch = !q
        || crate.name.toLowerCase().includes(q)
        || crate.contents.some((item) => item.name.toLowerCase().includes(q));
      return matchesLine && matchesMachine && matchesSearch;
    });
  }, [crates, crateLineFilter, crateMachineFilter, crateSearch]);

  const resolveProjectNameForCrate = (crate: Crate) => {
    if (crate.lineProjectId != null) {
      return lineProjects.find((project) => project.id === crate.lineProjectId)?.name ?? '';
    }
    return machineProjects.find((project) => project.id === crate.projectId)?.name ?? '';
  };

  const buildProjectCode = (projectName: string) => {
    const trimmed = projectName.trim();
    if (!trimmed) return 'PRJ';
    return trimmed.toUpperCase();
  };

  const openCrateReport = async (crate: Crate) => {
    const projectName = resolveProjectNameForCrate(crate) || '-';
    const projectCode = buildProjectCode(projectName);
    const totalWeight = crate.contents.reduce((acc, item) => acc + (item.weight || 0), 0);
    const reportDate = new Date().toLocaleString('tr-TR');
    let photoMarkup = '<div class="photo-placeholder">FOTOGRAF</div>';

    try {
      if (projectName !== '-') {
        const photo = await bridge.getShipmentCratePhoto({
          projectName,
          crateName: crate.name,
        });
        if (photo?.base64Data && photo?.contentType) {
          const dataUrl = `data:${photo.contentType};base64,${photo.base64Data}`;
          photoMarkup = `<img src="${dataUrl}" alt="Kasa Fotograf" />`;
        }
      }
    } catch (error) {
      console.error('Kasa fotografi getirilemedi', error);
    }
    const rows = crate.contents.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>-</td>
        <td>${item.name}</td>
        <td class="right">${item.weight?.toFixed(2) ?? '0'} kg</td>
      </tr>
    `).join('');

    const html = `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Kasa Detay Raporu</title>
          <style>
            @page { size: A4; margin: 24mm 20mm; }
            * { box-sizing: border-box; }
            body { font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; }
            .page { border: 1px solid #e2e8f0; border-radius: 20px; padding: 28px; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
            .title { font-size: 24px; font-weight: 800; }
            .subtitle { margin-top: 6px; font-weight: 700; color: #0f172a; }
            .subtitle .project { margin-left: 6px; font-weight: 700; color: #475569; }
            .date { margin-top: 16px; font-weight: 700; }
            .badge { background: #0f172a; color: #fff; border-radius: 12px; padding: 10px 16px; text-align: center; min-width: 120px; }
            .badge small { display: block; font-size: 11px; letter-spacing: 1px; color: #94a3b8; }
            .divider { margin: 18px 0 20px; border-top: 2px solid #0f172a; }
            .summary { display: grid; grid-template-columns: 0.9fr 1.5fr 0.8fr; gap: 16px; margin-bottom: 14px; align-items: stretch; }
            .stack { display: grid; gap: 12px; }
            .card { border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px 14px; }
            .card.blue { background: #f0f7ff; border-color: #cfe5ff; }
            .card h4 { margin: 0 0 6px; font-size: 11px; color: #64748b; letter-spacing: .5px; }
            .card .value { font-size: 18px; font-weight: 800; }
            .dims { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 18px; }
            .photo { border: 1px solid #e2e8f0; border-radius: 16px; background: #fff7ed; display: flex; align-items: center; justify-content: center; overflow: hidden; }
            .photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
            .photo-placeholder { color: #94a3b8; font-size: 14px; letter-spacing: 1px; }
            .logo { border: 1px solid #e2e8f0; border-radius: 16px; background: #fbbf24; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 32px; color: #111827; }
            table { width: 100%; border-collapse: collapse; margin-top: 6px; }
            thead th { background: #0f172a; color: #fff; font-size: 12px; padding: 10px; text-align: left; }
            tbody td { border-bottom: 1px solid #e2e8f0; padding: 10px; font-size: 12px; }
            .right { text-align: right; }
            .signatures { display: flex; justify-content: space-between; margin-top: 40px; }
            .sig { width: 40%; color: #64748b; font-size: 11px; }
            .sig .line { margin-top: 30px; border-top: 1px solid #e2e8f0; }
            .sig .name { margin-top: 6px; color: #0f172a; font-weight: 600; }
          </style>
        </head>
        <body>
          <div class="page">
            <div class="header">
              <div>
                <div class="title">KASA DETAY RAPORU</div>
                <div class="subtitle">LOGIPLAN PRO <span class="project">${projectName}</span></div>
                <div class="date">${reportDate}</div>
              </div>
              <div class="badge">
                <small>PROJE KODU</small>
                ${projectCode}
              </div>
            </div>
            <div class="divider"></div>
            <div class="summary">
              <div class="stack">
                <div class="card">
                  <h4>KASA ADI</h4>
                  <div class="value">${crate.name}</div>
                </div>
                <div class="card blue">
                  <h4>TOPLAM AGIRLIK</h4>
                  <div class="value">${totalWeight.toFixed(2)} KG</div>
                </div>
              </div>
              <div class="photo">
                ${photoMarkup}
              </div>
              <div class="logo">RM</div>
            </div>
            <div class="dims">
              <div class="card">
                <h4>BOY (MM)</h4>
                <div class="value">${Math.round(crate.dimensions.length)}</div>
              </div>
              <div class="card">
                <h4>EN (MM)</h4>
                <div class="value">${Math.round(crate.dimensions.width)}</div>
              </div>
              <div class="card">
                <h4>YUKSEKLIK (MM)</h4>
                <div class="value">${Math.round(crate.dimensions.height)}</div>
              </div>
            </div>
            <table>
              <thead>
                <tr>
                  <th style="width:60px;">SIRA</th>
                  <th style="width:140px;">SKU / KOD</th>
                  <th>URUN ACIKLAMASI</th>
                  <th class="right" style="width:120px;">AGIRLIK</th>
                </tr>
              </thead>
              <tbody>
                ${rows || '<tr><td colspan="4">Urun bulunamadi.</td></tr>'}
              </tbody>
            </table>
            <div class="signatures">
              <div class="sig">
                HAZIRLAYAN
                <div class="line"></div>
                <div class="name">Lojistik Sorumlusu</div>
              </div>
              <div class="sig" style="text-align:right;">
                KONTROL / ONAY
                <div class="line"></div>
                <div class="name">Operasyon Muduru</div>
              </div>
            </div>
          </div>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank', 'width=900,height=1200');
    if (!printWindow) return;
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    printWindow.onload = () => {
      printWindow.print();
    };
  };

  const readFileAsDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('Failed to read file.'));
      reader.readAsDataURL(file);
    });

  const resolveProjectName = () => {
    const lineId = Number(selectedLineProjectId);
    if (Number.isFinite(lineId) && lineId > 0) {
      return lineProjects.find((project) => project.id === lineId)?.name ?? '';
    }

    const machineId = Number(selectedMachineProjectId);
    if (Number.isFinite(machineId) && machineId > 0) {
      return machineProjects.find((project) => project.id === machineId)?.name ?? '';
    }

    return '';
  };

  const handleCreateCrate = async () => {
    const trimmedName = crateName.trim();
    if (!trimmedName) return;
    setPhotoError(null);
    setIsSubmitting(true);

    try {
      if (cratePhotos.length > 0) {
        const projectName = resolveProjectName();
        if (!projectName) {
          setPhotoError('Fotograf eklemek icin proje secimi gerekli.');
          return;
        }

        const files = await Promise.all(cratePhotos.map(async (file) => ({
          fileName: file.name,
          base64Data: await readFileAsDataUrl(file),
        })));

        await onUploadCratePhotos({
          projectName,
          crateName: trimmedName,
          files,
        });
      }

      onCreateCrate(trimmedName);
      setCrateName('');
      setCratePhotos([]);
      setCreateDialogOpen(false);
    } catch (error) {
      console.error('Kasa fotografi yuklenemedi', error);
      setPhotoError('Fotograflar kaydedilemedi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
  <div className="p-8 grid h-full min-h-0 grid-rows-[auto_1fr] gap-6">
    <div className="row-start-1 row-end-2">
      <h2 className="text-slate-900 text-2xl font-bold">Paketleme</h2>
    </div>

    <div className="row-start-2 row-end-3 grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-0">
      <div className="inventory-view flex flex-col min-h-0 h-full">
        <div className="inventory-view-header">
          <div>
            <h1>Kullanılabilir Ürünler</h1>
            <p>Kasaya eklemek için ürünleri seçin.</p>
          </div>
          <Badge variant="secondary" className="bg-slate-100 text-slate-600 border-transparent">
            {hasMachineSelection ? filteredProducts.length : 0}
          </Badge>
        </div>
        <div className="space-y-4 mb-4">
          <div className="space-y-2">
            <Label>Hat Projesi</Label>
            <Select value={selectedLineProjectId} onValueChange={onLineProjectChange}>
              <SelectTrigger>
                <SelectValue placeholder={isProjectsLoading ? 'Projeler yükleniyor...' : 'Hat projesi seçin'} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Hat projesi yok</SelectItem>
                {lineProjects
                  .slice()
                  .sort((a, b) => a.name.localeCompare(b.name, 'tr-TR'))
                  .map((project) => (
                  <SelectItem key={project.id} value={String(project.id)}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Makine Projesi</Label>
            <Select value={selectedMachineProjectId} onValueChange={onMachineProjectChange}>
              <SelectTrigger>
                <SelectValue placeholder="Makine projesi seçin (opsiyonel)" />
              </SelectTrigger>
              <SelectContent>
                {machineProjects
                  .filter((project) => {
                    if (selectedLineProjectId && selectedLineProjectId !== 'none') {
                      return String(project.parentProjectId ?? '') === selectedLineProjectId;
                    }
                    return project.parentProjectId == null;
                  })
                  .sort((a, b) => a.name.localeCompare(b.name, 'tr-TR'))
                  .map((project) => (
                    <SelectItem key={project.id} value={String(project.id)}>
                      {project.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          {projectsError && (
            <p className="text-xs text-red-600">{projectsError}</p>
          )}
        </div>
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-slate-200 bg-white inventory-scroll">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6 text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">
                    Ürün
                  </TableHead>
                  <TableHead className="text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">
                    Ölçüler (mm)
                  </TableHead>
                  <TableHead className="text-center text-sm font-medium text-muted-foreground sticky top-0 z-10 bg-white">
                    Seç
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!hasMachineSelection && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-slate-600">
                      Makine projesi seçin.
                    </TableCell>
                  </TableRow>
                )}
                {hasMachineSelection && filteredProducts.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-slate-600">
                      Bu projeye ait ürün bulunamadı.
                    </TableCell>
                  </TableRow>
                )}
                {hasMachineSelection && filteredProducts.map((p) => {
                  const isSelected = selectedProductIds.includes(p.id);
                  return (
                    <TableRow
                      key={p.id}
                      onClick={() => onToggleProductSelection(p.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-inventory-panel' : 'hover:bg-slate-50'
                      }`}
                    >
                      <TableCell className="pl-6 text-sm text-slate-700">
                        <div className="font-semibold text-slate-900">{p.name}</div>
                      </TableCell>
                      <TableCell className="text-sm text-slate-700">
                        {p.dimensions.length}x{p.dimensions.width}x{p.dimensions.height}
                      </TableCell>
                      <TableCell className="text-center text-sm text-slate-700">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => onToggleProductSelection(p.id)}
                          onClick={(event) => event.stopPropagation()}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
        <div className="mt-4 border-t border-inventory-border-subtle pt-4">
          <Button
            disabled={selectedProductIds.length === 0 || !selectedMachineProjectId}
            onClick={() => setCreateDialogOpen(true)}
            className="inventory-btn-primary w-full"
          >
            Seçilenleri Kasaya Ekle
          </Button>
        </div>
        <AlertDialog open={isCreateDialogOpen} onOpenChange={setCreateDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Kasa ismi girin</AlertDialogTitle>
              <AlertDialogDescription>
                Seçilen ürünler için oluşturulacak kasaya bir isim verin.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-1">
              <Label>Kasa ismi</Label>
              <Input
                value={crateName}
                onChange={(event) => setCrateName(event.target.value)}
                placeholder="Örn: HF908 - Kasa 01"
              />
            </div>
            <div className="space-y-1">
              <Label>Kasa fotograflari</Label>
              <Input
                type="file"
                accept="image/*"
                multiple
                onChange={(event) => setCratePhotos(Array.from(event.target.files ?? []))}
              />
              {cratePhotos.length > 0 && (
                <div className="text-xs text-slate-500">
                  {cratePhotos.length} fotograf secildi.
                </div>
              )}
            </div>
            {photoError && (
              <p className="text-xs text-red-600">{photoError}</p>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel>Vazgeç</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleCreateCrate}
                disabled={!crateName.trim() || isSubmitting}
              >
                Oluştur
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="lg:col-span-2 min-h-0 flex flex-col">
        <div className="inventory-view flex flex-col min-h-0">
          <div className="inventory-view-header">
            <div>
              <h1>Paketlenen Kasalar</h1>
              <p>Oluşturulan kasaları buradan takip edin.</p>
            </div>
          </div>

          <div className="space-y-4 mb-4">
            <div className="space-y-1">
              <Label>Kasa adı veya içerik ara</Label>
              <Input
                placeholder="Kasa adı veya içerik ara..."
                value={crateSearch}
                onChange={(event) => setCrateSearch(event.target.value)}
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1">
                <Label>Hat Projesi</Label>
                <Select value={crateLineFilter} onValueChange={setCrateLineFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Hat projesi seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tüm Hatlar</SelectItem>
                    {lineProjects
                      .slice()
                      .sort((a, b) => a.name.localeCompare(b.name, 'tr-TR'))
                      .map((project) => (
                        <SelectItem key={project.id} value={String(project.id)}>
                          {project.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Makine Projesi</Label>
                <Select value={crateMachineFilter} onValueChange={setCrateMachineFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Makine projesi seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tüm Makineler</SelectItem>
                    {filteredMachineProjects
                      .slice()
                      .sort((a, b) => a.name.localeCompare(b.name, 'tr-TR'))
                      .map((project) => (
                        <SelectItem key={project.id} value={String(project.id)}>
                          {project.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto inventory-scroll">
            {crates.length === 0 && (
              <div className="inventory-loading">Henüz kasa oluşturulmadı.</div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {crates.length > 0 && filteredCrates.length === 0 && (
                <div className="inventory-loading sm:col-span-2">Eşleşen kasa bulunamadı.</div>
              )}
              {filteredCrates.map(crate => (
                <div
                  key={crate.id}
                  className="rounded-2xl border border-inventory-border-subtle bg-white p-4 shadow-sm"
                >
                  <div className="flex justify-between items-start gap-3">
                    <div className="flex items-center gap-2">
                      <Box className="text-amber-600" />
                      <span className="font-semibold text-inventory-text-main">{crate.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        onClick={() => openCrateReport(crate)}
                      >
                        <Printer size={14} />
                        PDF
                      </Button>
                      <Badge variant="secondary" className={crateStatusStyles[crate.status]}>
                        {crateStatusLabels[crate.status]}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-slate-400 hover:text-red-600"
                        onClick={(e) => onDeleteCrate(crate.id, e)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-inventory-text-muted space-y-1">
                    <div>
                      Hat: {lineProjects.find((p) => p.id === (crate.lineProjectId ?? null))?.name ?? '-'}
                    </div>
                    <div>
                      Makine: {machineProjects.find((p) => p.id === crate.projectId)?.name ?? '-'}
                    </div>
                  </div>
                  <div className="mt-3 text-xs text-inventory-text-muted">
                    Ölçüler: {crate.dimensions.length}x{crate.dimensions.width}x{crate.dimensions.height} mm
                  </div>
                  <div className="mt-3 rounded-xl border border-inventory-border-subtle bg-inventory-panel/70 p-3 text-xs space-y-1">
                    <div className="font-semibold text-inventory-text-main">İçerik</div>
                    {crate.contents.map(p => (
                      <div key={p.id} className="flex justify-between">
                        <span>{p.name}</span>
                        <span className="text-inventory-text-muted">x1</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  );
};

export default LogisticsPackaging;
