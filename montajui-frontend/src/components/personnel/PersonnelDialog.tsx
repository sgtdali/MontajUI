import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../ui/select";
import type { PersonnelEmploymentStatus } from "../../types/personnel";

type Department = "Kurulum" | "Montaj";
type Role =
  | "Akiskan Operatoru"
  | "Elektrik Operatoru"
  | "Kurulum Muhendisi"
  | "Kurulum Ekip Lideri"
  | "Mekanik Operatoru"
  | "Montaj Muhendisi"
  | "Montaj Ekip Lideri";

export type PersonnelForm = {
  firstName: string;
  lastName: string;
  department: Department;
  role: Role;
  employmentStatus: PersonnelEmploymentStatus;
};

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title?: string;
  initial?: PersonnelForm | null;
  roleOptions: Role[];              // parent'tan departmana göre geliyor
  submitting?: boolean;             // Kaydediliyor... kontrolü
  errorText?: string | null;        // form hatası göstermek istersen
  onSubmit: (payload: PersonnelForm) => void;
};

const emptyForm: PersonnelForm = {
  firstName: "",
  lastName: "",
  department: "Kurulum",
  role: "Akiskan Operatoru",
  employmentStatus: "Active",
};

export default function PersonnelDialog({
  open,
  onOpenChange,
  title = "Yeni Personel",
  initial,
  roleOptions,
  submitting,
  errorText,
  onSubmit,
}: Props) {
  const [form, setForm] = useState<PersonnelForm>(emptyForm);

  useEffect(() => {
    setForm(initial ?? emptyForm);
  }, [initial, open]);

  // departman değişince ilk uygun rolü otomatik ata
  useEffect(() => {
    if (roleOptions.length && !roleOptions.includes(form.role)) {
      setForm((f) => ({ ...f, role: roleOptions[0] }));
    }
  }, [roleOptions]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(form);
          }}
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="firstName">Ad*</Label>
              <Input
                id="firstName"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                required
                className="bg-[#f3f3f5]"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="lastName">Soyad*</Label>
              <Input
                id="lastName"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                required
                className="bg-[#f3f3f5]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="grid gap-2">
              <Label>Departman</Label>
              <Select
                value={form.department}
                onValueChange={(v: Department) => {
                  // departmana göre default role set edilsin
                  const nextRoles =
                    v === "Montaj"
                      ? ["Mekanik Operatoru", "Montaj Muhendisi", "Montaj Ekip Lideri"]
                      : ["Akiskan Operatoru", "Elektrik Operatoru", "Kurulum Muhendisi", "Kurulum Ekip Lideri"];
                  setForm((f) => ({ ...f, department: v, role: nextRoles[0] as Role }));
                }}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Kurulum">Kurulum</SelectItem>
                  <SelectItem value="Montaj">Montaj</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>Rol</Label>
              <Select
                value={form.role}
                onValueChange={(v: Role) => setForm({ ...form, role: v })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {roleOptions.map((r) => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>Çalışma Durumu</Label>
              <Select
                value={form.employmentStatus}
                onValueChange={(v: PersonnelEmploymentStatus) => setForm({ ...form, employmentStatus: v })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Aktif</SelectItem>
                  <SelectItem value="Inactive">Pasif</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {errorText && <div className="text-red-600 text-sm">{errorText}</div>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Vazgeç
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Kaydediliyor..." : "Kaydet"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
