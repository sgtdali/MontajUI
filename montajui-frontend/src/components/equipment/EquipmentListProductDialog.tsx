import { useCallback, useEffect, useMemo, useState } from "react";
import type { FC } from "react";
import { useAuth } from "../../context/AuthContext";
import apiClient from "../../apiConfig";
import { fetchSuppliers, createSupplier } from "../../api/suppliers";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../ui/select";
import type { EquipmentItem } from "./EquipmentList"; // mevcut tipinden al
import { Switch } from "../ui/switch";
import { cn } from "../ui/utils";

type EquipmentFormLike = {
  kalemNo: string;
  kalemTanim: string;
  olcuAciklama: string;
  ureticiKodu: string;
  ureticiKodu2: string;
  supplierId: string;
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
  existingItems: EquipmentItem[];
}

const DURUM_OPTIONS: Array<EquipmentFormLike["durum"]> = ["aktif", "bakimda", "taslak"];

const emptyForm: EquipmentFormLike = {
  kalemNo: "",
  kalemTanim: "",
  olcuAciklama: "",
  ureticiKodu: "",
  ureticiKodu2: "",
  supplierId: "",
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

const EquipmentListProductDialog: FC<Props> = ({ isOpen, onClose, onSave, item, existingItems }) => {
  const [form, setForm] = useState<EquipmentFormLike>(emptyForm);
  const editingId = item?.equipmentItemID ?? null;
  const [locations, setLocations] = useState<LocationDto[]>([]);
  const { hasRole } = useAuth();
  // Mükerrer Kayıt Kontrolü
  const isDuplicate = existingItems.some(
    (existing) =>
      existing.kalemNo.trim().toLowerCase() === form.kalemNo.trim().toLowerCase() &&
      existing.equipmentItemID !== editingId
  );

  // Mevcut Kategoriler (ana/ara/alt gruplar)
  const categories = useMemo(
    () => Array.from(new Set(existingItems.map((i) => i.anaGrup).filter(Boolean))) as string[],
    [existingItems],
  );
  const subCategories = useMemo(() => {
    const source = form.anaGrup
      ? existingItems.filter((i) => i.anaGrup === form.anaGrup)
      : existingItems;
    return Array.from(new Set(source.map((i) => i.araGrup).filter(Boolean))) as string[];
  }, [existingItems, form.anaGrup]);
  const subSubCategories = useMemo(() => {
    const source = form.anaGrup
      ? existingItems.filter((i) => i.anaGrup === form.anaGrup)
      : existingItems;
    return Array.from(new Set(source.map((i) => i.altGrup).filter(Boolean))) as string[];
  }, [existingItems, form.anaGrup]);
  const [supplierList, setSupplierList] = useState<Array<{ supplierId: number; name: string }>>([]);
  const [isLoadingSuppliers, setIsLoadingSuppliers] = useState(false);
  const [supplierError, setSupplierError] = useState<string | null>(null);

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
        kalemNo: item.kalemNo ?? "",
        kalemTanim: item.kalemTanim ?? "",
        olcuAciklama: item.olcuAciklama ?? "",
        ureticiKodu: item.ureticiKodu ?? "",
        ureticiKodu2: item.ureticiKodu2 ?? "",
        supplierId: item.supplierId ? String(item.supplierId) : "",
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
        isCalibrationRequired: Boolean(item.isCalibrationRequired),
        lastCalibrationDate: dateInputValue(item.lastCalibrationDate),
        calibrationIntervalDays: item.calibrationIntervalDays?.toString() ?? "",
      });
    } else {
      setForm(emptyForm);
    }
  }, [item, isOpen]);

  const loadSuppliers = useCallback(async () => {
    try {
      setIsLoadingSuppliers(true);
      setSupplierError(null);
      const data = await fetchSuppliers(false);
      setSupplierList(data.map((s) => ({ supplierId: s.supplierId, name: s.name })));
    } catch (err) {
      console.error("Tedarikçiler yüklenemedi", err);
      setSupplierError("Tedarikçi listesi yüklenemedi.");
    } finally {
      setIsLoadingSuppliers(false);
    }
  }, []);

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
    if (!form.lokasyon) {
      window.alert("Lütfen bir lokasyon seçiniz.");
      return;
    }
    if (isDuplicate) {
      // Uyarı verilsin ama kaydedebilsin mi? User: "uyarı versin" dedi sadece.
      // Genelde mükerrer kaydı engellemek daha sağlıklıdır ama "uyarı" denince bazen sadece görsel kast edilir.
      // Ancak mükerrer stok kodu ciddi sorun. Şimdilik engelleyelim mi?
      // User "uyarı versin" dedi, "kaydetmesin" demedi ama kod primary key gibiyse sorun olur.
      // Kod uniqueness backend tarafinda handle ediliyor mu bilmiyoruz ama front-end'de uyaralim.
      // Şimdilik sadece görsel uyarı JSX'de olacak. Submit engelleyip engellememek size kalmış.
      // Ben "Devam etmek istiyor musunuz?" gibi bir confirm koyabilirim veya direkt engelleyebilirim.
      // Kullanıcı en başta "uyarı versin" dedi. Ben save butonunu disable etmeyeceğim ama kırmızı yazı koyacağım.
      // Ancak burada "duplicate" varsa submit'te de bir confirm alabiliriz.
      // Basitlik adina: Duplicate varsa confirm soralim.
      if (!window.confirm("Bu Kalem No ile başka bir kayıt var. Yine de devam etmek istiyor musunuz?")) {
        return;
      }
    }
    onSave(form, editingId);
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    void loadLocations();
    void loadSuppliers();
  }, [isOpen, loadLocations, loadSuppliers]);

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
              <Input
                id="kalemNo"
                value={form.kalemNo}
                onChange={(e) => setForm({ ...form, kalemNo: e.target.value })}
                required
                className={cn("bg-[#f3f3f5]", isDuplicate && "border-red-500 focus-visible:ring-red-500")}
              />
              {isDuplicate && (
                <p className="text-sm font-medium text-red-600">
                  Bu Kalem No sistemde zaten kayıtlı!
                </p>
              )}
            </div>
            {hasRole('Admin') && (
              <div className="grid gap-2">
                <Label htmlFor="fiyat">Fiyat</Label>
                <Input id="fiyat" type="number" step="0.01" min="0" value={form.fiyat} onChange={(e) => setForm({ ...form, fiyat: e.target.value })} className="bg-[#f3f3f5]" />
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="minStock">Kritik Stok (Min)</Label>
              <Input
                id="minStock"
                type="number"
                min="0"
                value={form.minStock}
                onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                className="bg-[#f3f3f5]"
                placeholder="Örn. 10"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="lokasyon">Lokasyon*</Label>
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
              <Label htmlFor="anaGrup">Kategori</Label>
              <Select
                value={form.anaGrup || undefined}
                onValueChange={(value) => setForm({ ...form, anaGrup: value })}
              >
                <SelectTrigger id="anaGrup" className="bg-[#f3f3f5]">
                  <SelectValue placeholder="Kategori seçin veya yazın..." />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                  {form.anaGrup && !categories.includes(form.anaGrup) && (
                    <SelectItem value={form.anaGrup}>{form.anaGrup}</SelectItem>
                  )}
                </SelectContent>
              </Select>
              <div
                className="text-[10px] text-slate-400 text-right cursor-pointer hover:text-slate-600"
                onClick={() => {
                  const val = window.prompt("Yeni kategori giriniz:", form.anaGrup);
                  if (val !== null) setForm({ ...form, anaGrup: val });
                }}
              >
                Manuel giriş / Düzeltme
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="araGrup">Ara Grup</Label>
              <Select
                value={form.araGrup || undefined}
                onValueChange={(value) => setForm({ ...form, araGrup: value })}
              >
                <SelectTrigger id="araGrup" className="bg-[#f3f3f5]">
                  <SelectValue placeholder="Ara grup seçin veya yazın..." />
                </SelectTrigger>
                <SelectContent>
                  {subCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                  {form.araGrup && !subCategories.includes(form.araGrup) && (
                    <SelectItem value={form.araGrup}>{form.araGrup}</SelectItem>
                  )}
                </SelectContent>
              </Select>
              <div
                className="text-[10px] text-slate-400 text-right cursor-pointer hover:text-slate-600"
                onClick={() => {
                  const val = window.prompt("Yeni ara grup giriniz:", form.araGrup);
                  if (val !== null) setForm({ ...form, araGrup: val });
                }}
              >
                Manuel giriş / Düzeltme
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="altGrup">Alt Grup</Label>
              <Select
                value={form.altGrup || undefined}
                onValueChange={(value) => setForm({ ...form, altGrup: value })}
              >
                <SelectTrigger id="altGrup" className="bg-[#f3f3f5]">
                  <SelectValue placeholder="Alt grup seçin veya yazın..." />
                </SelectTrigger>
                <SelectContent>
                  {subSubCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                  {form.altGrup && !subSubCategories.includes(form.altGrup) && (
                    <SelectItem value={form.altGrup}>{form.altGrup}</SelectItem>
                  )}
                </SelectContent>
              </Select>
              <div
                className="text-[10px] text-slate-400 text-right cursor-pointer hover:text-slate-600"
                onClick={() => {
                  const val = window.prompt("Yeni alt grup giriniz:", form.altGrup);
                  if (val !== null) setForm({ ...form, altGrup: val });
                }}
              >
                Manuel giriş / Düzeltme
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="tedarikci">Tedarikçi</Label>
              <Select
                value={form.supplierId || undefined}
                onValueChange={(value) => {
                  const parsed = Number(value);
                  const selected = supplierList.find((s) => s.supplierId === parsed);
                  setForm({
                    ...form,
                    supplierId: value,
                    tedarikci: selected?.name ?? form.tedarikci,
                  });
                }}
              >
                <SelectTrigger id="tedarikci" className="bg-[#f3f3f5]">
                  <SelectValue placeholder={form.tedarikci || "Tedarikçi seçin veya yazın..."} />
                </SelectTrigger>
                <SelectContent>
                  {supplierList.map((sup) => (
                    <SelectItem key={sup.supplierId} value={String(sup.supplierId)}>
                      {sup.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div
                className="text-[10px] text-slate-400 text-right cursor-pointer hover:text-slate-600"
                onClick={() => {
                  const val = window.prompt("Yeni tedarikçi adı giriniz:", form.tedarikci);
                  if (!val) {
                    return;
                  }
                  void (async () => {
                    try {
                      const created = await createSupplier({ name: val, isActive: true });
                      await loadSuppliers();
                      setForm({ ...form, supplierId: String(created.supplierId), tedarikci: created.name });
                    } catch (err) {
                      console.error("Tedarikçi oluşturulamadı", err);
                      window.alert("Tedarikçi eklenemedi.");
                    }
                  })();
                }}
              >
                Manuel giriş / Düzeltme
              </div>
              {supplierError && (
                <p className="text-xs text-destructive">{supplierError}</p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ureticiKodu">Üretici Kodu</Label>
              <Input id="ureticiKodu" value={form.ureticiKodu} onChange={(e) => setForm({ ...form, ureticiKodu: e.target.value })} className="bg-[#f3f3f5]" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ureticiKodu2">Üretici Kodu 2</Label>
              <Input id="ureticiKodu2" value={form.ureticiKodu2} onChange={(e) => setForm({ ...form, ureticiKodu2: e.target.value })} className="bg-[#f3f3f5]" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="sayimTarihi">Sayım Tarihi</Label>
              <Input id="sayimTarihi" type="date" value={form.sayimTarihi} onChange={(e) => setForm({ ...form, sayimTarihi: e.target.value })} className="bg-[#f3f3f5]" />
            </div>
            {/* Son Kullanım Tarihi gizlendi - backend'de hala var */}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="olcuAciklama">Ölçü Açıklaması*</Label>
            <Textarea id="olcuAciklama" rows={3} value={form.olcuAciklama} onChange={(e) => setForm({ ...form, olcuAciklama: e.target.value })} required className="bg-[#f3f3f5]" />
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-base font-semibold text-slate-900">Kalibrasyon</p>
                <p className="text-sm text-slate-600">
                  {form.isCalibrationRequired
                    ? calibrationStatusMeta.description
                    : "Bu ekipman için kalibrasyon takibi zorunlu değil."}
                </p>
              </div>
              <div className="flex items-center gap-3 text-sm font-semibold text-slate-700">
                <Switch
                  id="isCalibrationRequired"
                  checked={form.isCalibrationRequired}
                  onCheckedChange={(checked) =>
                    setForm((prev) => ({ ...prev, isCalibrationRequired: checked }))
                  }
                  className="h-5 w-10"
                />
                <span aria-live="polite">
                  {form.isCalibrationRequired ? "Kalibrasyon gerekli" : "Kalibrasyon kapalı"}
                </span>
              </div>
            </div>

            {form.isCalibrationRequired ? (
              <>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Son Kalibrasyon</p>
                    <p className="text-base font-semibold text-slate-900">
                      {formatDisplayDate(displayLastCalibration)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Kalibrasyon Aralığı
                    </p>
                    <p className="text-base font-semibold text-slate-900">{intervalLabel}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Takip Durumu</p>
                    <p className="text-base font-semibold text-slate-900">Takip Ediliyor</p>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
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
                      className="bg-white"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="lastCalibrationDate">Son kalibrasyon tarihi</Label>
                    <Input
                      id="lastCalibrationDate"
                      type="date"
                      value={form.lastCalibrationDate}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, lastCalibrationDate: e.target.value }))
                      }
                      className="bg-white"
                    />
                  </div>
                </div>

                <div className="grid gap-1 text-sm text-slate-600">
                  <p className="font-semibold text-slate-700">Bilgilendirme</p>
                  <p>
                    Kalibrasyon aralığı ve tarihini güncellemek, zimmet işlemlerinde kullanıcının
                    hatırlatma almasını sağlar.
                  </p>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">
                Kalibrasyon takibi devredışı; bu ekipmanın kalibrasyona ihtiyacı yok.
              </p>
            )}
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
