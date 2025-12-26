import React, { useMemo, useState } from 'react';
import { Box, Trash2 } from 'lucide-react';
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
  onDeleteCrate,
}) => {
  const [crateSearch, setCrateSearch] = useState('');
  const [crateLineFilter, setCrateLineFilter] = useState('all');
  const [crateMachineFilter, setCrateMachineFilter] = useState('all');
  const [isCreateDialogOpen, setCreateDialogOpen] = useState(false);
  const [crateName, setCrateName] = useState('');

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

  const handleCreateCrate = () => {
    const trimmedName = crateName.trim();
    if (!trimmedName) return;
    onCreateCrate(trimmedName);
    setCrateName('');
    setCreateDialogOpen(false);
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
            <AlertDialogFooter>
              <AlertDialogCancel>Vazgeç</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleCreateCrate}
                disabled={!crateName.trim()}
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
