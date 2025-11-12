import type { FC, ReactNode } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { AlertTriangle } from "lucide-react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
};

const InventoryConfirmDialog: FC<Props> = ({
  open,
  onOpenChange,
  title = "Emin misiniz?",
  message = "Bu işlem geri alınamaz.",
  confirmLabel = "Evet, sil",
  cancelLabel = "Vazgeç",
  onConfirm,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="flex flex-row items-center gap-3">
          <AlertTriangle className="h-6 w-6 text-amber-600" />
          <DialogTitle className="text-base">{title}</DialogTitle>
        </DialogHeader>

        <div className="text-slate-600">
          {message}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default InventoryConfirmDialog;
