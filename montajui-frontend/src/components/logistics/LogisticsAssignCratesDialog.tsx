import React, { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import type { Crate, Shipment } from './types';

type LogisticsAssignCratesDialogProps = {
  shipment: Shipment | null;
  availableCrates: Crate[];
  projectsById: Map<number, string>;
  onAssign: (shipmentId: number, crateIds: string[]) => void;
  onClose: () => void;
};

const LogisticsAssignCratesDialog: React.FC<LogisticsAssignCratesDialogProps> = ({
  shipment,
  availableCrates,
  projectsById,
  onAssign,
  onClose,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    setSelectedIds([]);
  }, [shipment]);

  const projectName = shipment?.projectId ? projectsById.get(shipment.projectId) : '';
  const isOpen = Boolean(shipment);

  const isAllSelected = selectedIds.length > 0 && selectedIds.length === availableCrates.length;
  const canAssign = Boolean(shipment && selectedIds.length > 0);

  const toggleSelection = (crateId: string) => {
    setSelectedIds((prev) =>
      prev.includes(crateId) ? prev.filter((id) => id !== crateId) : [...prev, crateId],
    );
  };

  const handleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(availableCrates.map((crate) => crate.id));
    }
  };

  const handleAssign = () => {
    if (!shipment) return;
    onAssign(shipment.id, selectedIds);
  };

  const sortedCrates = useMemo(
    () => [...availableCrates].sort((a, b) => a.name.localeCompare(b.name, 'tr-TR')),
    [availableCrates],
  );

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[720px]">
        <DialogHeader>
          <DialogTitle>Sevkiyata Kasa Ata</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-2xl border border-inventory-border-subtle bg-inventory-panel/70 p-4 text-sm text-inventory-text-muted">
            <div className="font-semibold text-inventory-text-main">{shipment?.name ?? '-'}</div>
            <div>Proje: {projectName || '-'}</div>
          </div>

          {availableCrates.length === 0 ? (
            <div className="inventory-loading">Bu proje için atanabilir kasa yok.</div>
          ) : (
            <>
              <div className="flex items-center gap-3 text-sm text-inventory-text-main">
                <Checkbox checked={isAllSelected} onCheckedChange={handleSelectAll} />
                <span>Tüm kasaları seç</span>
              </div>

              <div className="max-h-[320px] space-y-2 overflow-y-auto rounded-2xl border border-inventory-border-subtle bg-white p-3">
                {sortedCrates.map((crate) => (
                  <div
                    key={crate.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-inventory-border-subtle bg-inventory-panel/60 px-4 py-3"
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={selectedIds.includes(crate.id)}
                        onCheckedChange={() => toggleSelection(crate.id)}
                      />
                      <div>
                        <div className="font-semibold text-inventory-text-main">{crate.name}</div>
                        <div className="text-xs text-inventory-text-muted">
                          {crate.contents.length} ürün · {crate.dimensions.length}x{crate.dimensions.width} mm
                        </div>
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-inventory-text-muted">Bekliyor</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Vazgeç
          </Button>
          <Button type="button" onClick={handleAssign} disabled={!canAssign}>
            Kasaları Ata
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default LogisticsAssignCratesDialog;
