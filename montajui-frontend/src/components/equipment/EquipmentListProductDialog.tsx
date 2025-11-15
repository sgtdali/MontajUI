import { useCallback, useEffect, useState } from "react";
import type { FC } from "react";
import apiClient from "../../apiConfig";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../ui/select";
import type { EquipmentItem } from "./EquipmentList"; // mevcut tipinden al
import { Badge } from "../ui/badge";
import { Switch } from "../ui/switch";

type EquipmentFormLike = {
  siraNo: string;
  kalemNo: string;
  kalemTanim: string;
  olcuAciklama: string;
  ureticiKodu: string;
  ureticiKodu2: string;
  tedarikci: string;
  anaGrup: string;
  araGrup: string;
  altGrup: string;
  stok: string;
  durum: "aktif" | "bakimda" | "taslak";
  lokasyon: string;
  minStock: string;
  sonKullanimTarihi: string;
  sayimTarihi: string;
  fiyat: string;
  gorselUrl: string;
  isCalibrationRequired: boolean;
  lastCalibrationDate: string;
  calibrationIntervalDays: string;
};

interface LocationDto {
  locationId: number;
  code: string;
  description?: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: EquipmentFormLike, editingId: number | null) => void;
  item: EquipmentItem | null; // edit modunda doldurmak için
}

const DURUM_OPTIONS: Array<EquipmentFormLike["durum"]> = ["aktif", "bakimda", "taslak"];

const emptyForm: EquipmentFormLike = {
  siraNo: "",
  kalemNo: "",
  kalemTanim: "",
  olcuAciklama: "",
  ureticiKodu: "",
  ureticiKodu2: "",
  tedarikci: "",
  anaGrup: "",
  araGrup: "",
  altGrup: "",
  stok: "",
  durum: "aktif",
  lokasyon: "",
  minStock: "",
  sonKullanimTarihi: "",
  sayimTarihi: "",
  fiyat: "",
  gorselUrl: "",
  isCalibrationRequired: false,
  lastCalibrationDate: "",
  calibrationIntervalDays: "",
};

const dateInputValue = (v?: string | null) => (v ? v.slice(0, 10) : "");

type CalibrationStatusKey = "NOTREQUIRED" | "OK" | "DUESOON" | "OVERDUE" | "UNKNOWN";

const CALIBRATION_STATUS_META: Record<CalibrationStatusKey, { label: string; description: string; className: string }> =
  {
    NOTREQUIRED: {
      label: "Kalibrasyon Gerekmez",
      description: "Bu ekipman için kalibrasyon takibi zorunlu değil.",
      className: "bg-slate-200 text-slate-800",
    },
    OK: {
      label: "Kalibrasyon Güncel",
      description: "Belirlenen aralık içinde, teslimata hazır.",
      className: "bg-emerald-100 text-emerald-800",
    },
    DUESOON: {
      label: "Kalibrasyon Yaklaşıyor",
      description: "Aralık dolmak üzere, planlama önerilir.",
      className: "bg-amber-100 text-amber-900",
    },
    OVERDUE: {
      label: "Kalibrasyon Gecikmiş",
      description: "Kalibrasyon süresi dolmuş. İşleme kapatmayı düşünün.",
      className: "bg-red-100 text-red-800",
    },
    UNKNOWN: {
      label: "Kalibrasyon Bilgisi Eksik",
      description: "Kalibrasyon tarihi veya aralığı tanımlı değil.",
      className: "bg-slate-100 text-slate-700",
    },
  };

const resolveCalibrationStatusKey = (
  status?: string | null,
  isRequired?: boolean,
): CalibrationStatusKey => {
  if (!isRequired) {
    return "NOTREQUIRED";
  }

  if (!status) {
    return "UNKNOWN";
  }

  const normalized = status.toUpperCase() as CalibrationStatusKey;
  return CALIBRATION_STATUS_META[normalized] ? normalized : "UNKNOWN";
};

const formatDisplayDate = (value?: string | null) => {
  if (!value) {
    return "—";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }
  return parsed.toLocaleDateString("tr-TR");
};

const EquipmentListProductDialog: FC<Props> = ({ isOpen, onClose, onSave, item }) => {
  const [form, setForm] = useState<EquipmentFormLike>(emptyForm);
  const editingId = item?.equipmentItemID ?? null;
  const [locations, setLocations] = useState<LocationDto[]>([]);

  const calibrationStatusKey = resolveCalibrationStatusKey(
    item?.calibrationStatus,
    form.isCalibrationRequired,
  );
  const calibrationStatusMeta = CALIBRATION_STATUS_META[calibrationStatusKey];
  const displayLastCalibration =
    form.lastCalibrationDate || item?.lastCalibrationDate || null;
  const displayInterval =
    form.calibrationIntervalDays ||
    (item?.calibrationIntervalDays != null
      ? item.calibrationIntervalDays.toString()
      : "") ||
    "";
  const intervalLabel = displayInterval ? `${displayInterval} gün` : "—";

  useEffect(() => {
    if (item) {
      setForm({
        siraNo: item.siraNo?.toString() ?? "",
        kalemNo: item.kalemNo ?? "",
        kalemTanim: item.kalemTanim ?? "",
        olcuAciklama: item.olcuAciklama ?? "",
        ureticiKodu: item.ureticiKodu ?? "",
        ureticiKodu2: item.ureticiKodu2 ?? "",
        tedarikci: item.tedarikci ?? "",
        anaGrup: item.anaGrup ?? "",
        araGrup: item.araGrup ?? "",
        altGrup: item.altGrup ?? "",
        stok: item.stok?.toString() ?? "",
        durum: (item.durum as any) ?? "aktif",
        lokasyon: item.lokasyon ?? "",
        minStock: item.minStock?.toString() ?? "",
        sonKullanimTarihi: dateInputValue(item.sonKullanimTarihi),
        sayimTarihi: dateInputValue(item.sayimTarihi),
        fiyat: item.fiyat?.toString() ?? "",
        gorselUrl: item.gorselUrl ?? "",
        isCalibrationRequired: Boolean(item.isCalibrationRequired),
        lastCalibrationDate: dateInputValue(item.lastCalibrationDate),
        calibrationIntervalDays: item.calibrationIntervalDays?.toString() ?? "",
      });
    } else {
      setForm(emptyForm);
    }
  }, [item, isOpen]);

  const loadLocations = useCallback(async () => {
    try {
      const response = await apiClient.get<LocationDto[]>("/api/locations");
      setLocations(response.data);
    } catch (err) {
      console.error("Lokasyonlar yüklenemedi", err);
    }
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form, editingId);
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    void loadLocations();
  }, [isOpen, loadLocations]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[720px]">
        <DialogHeader>
          <DialogTitle>{editingId ? "Malzeme Düzenle" : "Yeni Malzeme Ekle"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          {/* zorunlu alanlar */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="kalemNo">Kalem No*</Label>
              <Input id="kalemNo" value={form.kalemNo} onChange={(e) => setForm({ ...form, kalemNo: e.target.value })} required   className="bg-[#f3f3f5]"/>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="kalemTanim">Kalem Tanımı*</Label>
              <Input id="kalemTanim" value={form.kalemTanim} onChange={(e) => setForm({ ...form, kalemTanim: e.target.value })} required  className="bg-[#f3f3f5]" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="anaGrup">Ana Grup*</Label>
              <Input id="anaGrup" value={form.anaGrup} onChange={(e) => setForm({ ...form, anaGrup: e.target.value })} required  className="bg-[#f3f3f5]"/>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="stok">Stok*</Label>
              <Input id="stok" type="number" min="0" value={form.stok} onChange={(e) => setForm({ ...form, stok: e.target.value })} required  className="bg-[#f3f3f5]"/>
            </div>
            <div className="grid gap-2">
              <Label>Durum</Label>
              <Select value={form.durum} onValueChange={(v: any) => setForm({ ...form, durum: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DURUM_OPTIONS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* isteğe bağlı alanlar */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="siraNo">Sıra No</Label>
              <Input id="siraNo" type="number" min="0" value={form.siraNo} onChange={(e) => setForm({ ...form, siraNo: e.target.value })}  className="bg-[#f3f3f5]"/>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="fiyat">Fiyat</Label>
              <Input id="fiyat" type="number" step="0.01" min="0" value={form.fiyat} onChange={(e) => setForm({ ...form, fiyat: e.target.value })}  className="bg-[#f3f3f5]"/>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="lokasyon">Lokasyon</Label>
              <Select value={form.lokasyon} onValueChange={(value) => setForm({ ...form, lokasyon: value })}>
                <SelectTrigger id="lokasyon">
                  <SelectValue placeholder="Bir lokasyon seçin" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((loc) => (
                    <SelectItem key={loc.locationId} value={loc.code}>
                      {loc.code}
                    </SelectItem>
                  ))}
                  {form.lokasyon && !locations.some((loc) => loc.code === form.lokasyon) && (
                    <SelectItem key="custom" value={form.lokasyon}>
                      {form.lokasyon}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="tedarikci">Tedarikçi</Label>
              <Input id="tedarikci" value={form.tedarikci} onChange={(e) => setForm({ ...form, tedarikci: e.target.value })}  className="bg-[#f3f3f5]"/>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ureticiKodu">Üretici Kodu</Label>
              <Input id="ureticiKodu" value={form.ureticiKodu} onChange={(e) => setForm({ ...form, ureticiKodu: e.target.value })}  className="bg-[#f3f3f5]"/>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ureticiKodu2">Üretici Kodu 2</Label>
              <Input id="ureticiKodu2" value={form.ureticiKodu2} onChange={(e) => setForm({ ...form, ureticiKodu2: e.target.value })}  className="bg-[#f3f3f5]"/>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="sonKullanimTarihi">Son Kullanım Tarihi</Label>
              <Input id="sonKullanimTarihi" type="date" value={form.sonKullanimTarihi} onChange={(e) => setForm({ ...form, sonKullanimTarihi: e.target.value })}  className="bg-[#f3f3f5]"/>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="sayimTarihi">Sayım Tarihi</Label>
              <Input id="sayimTarihi" type="date" value={form.sayimTarihi} onChange={(e) => setForm({ ...form, sayimTarihi: e.target.value })}  className="bg-[#f3f3f5]"/>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="gorselUrl">Görsel URL</Label>
            <Input id="gorselUrl" value={form.gorselUrl} onChange={(e) => setForm({ ...form, gorselUrl: e.target.value })}  className="bg-[#f3f3f5]"/>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="olcuAciklama">Ölçü Açıklaması*</Label>
            <Textarea id="olcuAciklama" rows={3} value={form.olcuAciklama} onChange={(e) => setForm({ ...form, olcuAciklama: e.target.value })} required  className="bg-[#f3f3f5]"/>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-base font-semibold text-slate-900">Kalibrasyon</p>
                <p className="text-sm text-slate-600">{calibrationStatusMeta.description}</p>
              </div>
              <Badge className={calibrationStatusMeta.className}>
                {calibrationStatusMeta.label}
              </Badge>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-xs uppercase tracking-wide text-slate-500">Son Kalibrasyon</p>
                <p className="text-base font-semibold text-slate-900">
                  {formatDisplayDate(displayLastCalibration)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-xs uppercase tracking-wide text-slate-500">Kalibrasyon Aralığı</p>
                <p className="text-base font-semibold text-slate-900">{intervalLabel}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-xs uppercase tracking-wide text-slate-500">Takip Durumu</p>
                <p className="text-base font-semibold text-slate-900">
                  {form.isCalibrationRequired ? "Takip Ediliyor" : "Gerekli Değil"}
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-3">
                <div>
                  <Label htmlFor="isCalibrationRequired" className="font-semibold">
                    Kalibrasyon gerekli mi?
                  </Label>
                  <p className="text-sm text-slate-500">
                    {form.isCalibrationRequired
                      ? "Kalibrasyon takibini zorunlu kılar."
                      : "Bu ekipman için kalibrasyon zorunlu değil."}
                  </p>
                </div>
                <Switch
                  id="isCalibrationRequired"
                  checked={form.isCalibrationRequired}
                  onCheckedChange={(checked) =>
                    setForm((prev) => ({ ...prev, isCalibrationRequired: checked }))
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="calibrationIntervalDays">Kalibrasyon aralığı (gün)</Label>
                <Input
                  id="calibrationIntervalDays"
                  type="number"
                  min={0}
                  placeholder="Örn. 180"
                  value={form.calibrationIntervalDays}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, calibrationIntervalDays: e.target.value }))
                  }
                  disabled={!form.isCalibrationRequired}
                  className="bg-white"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="lastCalibrationDate">Son kalibrasyon tarihi</Label>
                <Input
                  id="lastCalibrationDate"
                  type="date"
                  value={form.lastCalibrationDate}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, lastCalibrationDate: e.target.value }))
                  }
                  disabled={!form.isCalibrationRequired}
                  className="bg-white"
                />
              </div>
              <div className="grid gap-1 text-sm text-slate-600">
                <p className="font-semibold text-slate-700">Bilgilendirme</p>
                <p>
                  Kalibrasyon aralığı ve tarihini güncellemek, zimmet işlemlerinde kullanıcıya
                  hatırlatma yapılmasını sağlar.
                </p>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Vazgeç</Button>
            <Button type="submit">Kaydet</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EquipmentListProductDialog;
