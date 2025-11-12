import type { FC } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { CheckCircle2, AlertCircle } from "lucide-react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  message: string;
  variant?: "success" | "error";
  title?: string;
  onClose?: () => void;
};

const InventoryFeedbackDialog: FC<Props> = ({
  open,
  onOpenChange,
  message,
  variant = "success",
  title,
  onClose,
}) => {
  const isSuccess = variant === "success";
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) onClose?.(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="flex flex-row items-center gap-3">
          <span className={isSuccess ? "text-green-600" : "text-red-600"}>
            {isSuccess ? <CheckCircle2 className="h-6 w-6" /> : <AlertCircle className="h-6 w-6" />}
          </span>
          <DialogTitle className="text-base">
            {title ?? (isSuccess ? "İşlem başarılı" : "Bir sorun oluştu")}
          </DialogTitle>
        </DialogHeader>
        <div className="text-slate-600">{message}</div>
        <DialogFooter>
          <Button onClick={() => { onOpenChange(false); onClose?.(); }}>Tamam</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default InventoryFeedbackDialog;
