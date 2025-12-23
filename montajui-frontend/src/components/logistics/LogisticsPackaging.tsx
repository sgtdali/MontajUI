import React from 'react';
import { Box, Trash2 } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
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
  onCreateCrate: () => void;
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
  const selectedMachineId = Number(selectedMachineProjectId);
  const selectedLineId = Number(selectedLineProjectId);
  const hasMachineSelection = Number.isFinite(selectedMachineId) && selectedMachineId > 0;
  const hasLineSelection = Number.isFinite(selectedLineId) && selectedLineId > 0;

  const filteredProducts = products.filter((product) => {
    if (hasMachineSelection) {
      return product.projectId === selectedMachineId;
    }
    if (hasLineSelection) {
      return product.lineProjectId === selectedLineId;
    }
    return false;
  });

  return (
  <div className="p-8 space-y-6 h-full min-h-0">
    <div>
      <h2 className="text-slate-900 text-2xl font-bold">Paketleme</h2>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-0">
      <div className="inventory-view flex flex-col min-h-0">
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
                    if (selectedLineProjectId) {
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
        <div className="flex-1 overflow-y-auto space-y-2">
          {!hasMachineSelection && (
            <div className="inventory-loading">Makine projesi seçin.</div>
          )}
          {hasMachineSelection && filteredProducts.length === 0 && (
            <div className="inventory-loading">Bu projeye ait ürün bulunamadı.</div>
          )}
          {hasMachineSelection && filteredProducts.map(p => {
            const isSelected = selectedProductIds.includes(p.id);
            return (
              <div
                key={p.id}
                onClick={() => onToggleProductSelection(p.id)}
                className={`cursor-pointer rounded-2xl border px-4 py-3 transition ${
                  isSelected
                    ? 'border-inventory-primary bg-inventory-panel'
                    : 'border-inventory-border-subtle bg-white hover:border-inventory-primary/60'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-inventory-text-main">{p.name}</div>
                    <div className="text-xs text-inventory-text-muted">
                      {p.dimensions.length}x{p.dimensions.width}x{p.dimensions.height} mm
                    </div>
                  </div>
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => onToggleProductSelection(p.id)}
                    onClick={(event) => event.stopPropagation()}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-4 border-t border-inventory-border-subtle pt-4">
          <Button
            disabled={selectedProductIds.length === 0 || !selectedMachineProjectId}
            onClick={onCreateCrate}
            className="inventory-btn-primary w-full"
          >
            Seçilenleri Kasaya Ekle
          </Button>
        </div>
      </div>

      <div className="lg:col-span-2 space-y-4 min-h-0">
        <div className="inventory-view">
          <div className="inventory-view-header">
            <div>
              <h1>Paketlenen Kasalar</h1>
              <p>Oluşturulan kasaları buradan takip edin.</p>
            </div>
          </div>

          {crates.length === 0 && (
            <div className="inventory-loading">Henüz kasa oluşturulmadı.</div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {crates.map(crate => (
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
  );
};

export default LogisticsPackaging;
