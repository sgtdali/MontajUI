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
  sonKullanimTarihi: string;
  sayimTarihi: string;
  fiyat: string;
  gorselUrl: string;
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
  sonKullanimTarihi: "",
  sayimTarihi: "",
  fiyat: "",
  gorselUrl: "",
};

const dateInputValue = (v?: string | null) => (v ? v.slice(0, 10) : "");

const EquipmentListProductDialog: FC<Props> = ({ isOpen, onClose, onSave, item }) => {
  const [form, setForm] = useState<EquipmentFormLike>(emptyForm);
  const editingId = item?.equipmentItemID ?? null;
  const [locations, setLocations] = useState<LocationDto[]>([]);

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
        sonKullanimTarihi: dateInputValue(item.sonKullanimTarihi),
        sayimTarihi: dateInputValue(item.sayimTarihi),
        fiyat: item.fiyat?.toString() ?? "",
        gorselUrl: item.gorselUrl ?? "",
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
              <Select id="lokasyon" value={form.lokasyon} onValueChange={(value) => setForm({ ...form, lokasyon: value })}>
                <SelectTrigger>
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
