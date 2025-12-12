import { useEffect, useMemo, useState } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { Switch } from "../ui/switch";
import { fetchSuppliers, createSupplier, updateSupplier, type Supplier } from "../../api/suppliers";
import { Plus, X } from "lucide-react";

type FormState = {
  name: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  isActive: boolean;
};

const emptyForm: FormState = {
  name: "",
  contactName: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
  isActive: true,
};

export const EquipmentSuppliersPage = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [isSaving, setIsSaving] = useState(false);
  const [filter, setFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const loadSuppliers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchSuppliers(true);
      setSuppliers(data);
    } catch (err) {
      console.error("Suppliers load failed", err);
      setError("Tedarikçi listesi getirilemedi.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSuppliers();
  }, []);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.contactName ?? "").toLowerCase().includes(q) ||
        (s.email ?? "").toLowerCase().includes(q),
    );
  }, [filter, suppliers]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Tedarikçi adı zorunlu.");
      return;
    }
    try {
      setIsSaving(true);
      const payload = {
        name: form.name.trim(),
        contactName: form.contactName.trim() || null,
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
        address: form.address.trim() || null,
        notes: form.notes.trim() || null,
        isActive: form.isActive,
      };
      if (editingId) {
        await updateSupplier(editingId, payload);
      } else {
        await createSupplier(payload);
      }
      setForm(emptyForm);
      setEditingId(null);
      await loadSuppliers();
      setShowForm(false);
    } catch (err) {
      console.error("Save supplier failed", err);
      setError("Tedarikçi kaydedilemedi.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (supplier: Supplier) => {
    try {
      await updateSupplier(supplier.supplierId, {
        name: supplier.name,
        contactName: supplier.contactName,
        phone: supplier.phone,
        email: supplier.email,
        address: supplier.address,
        notes: supplier.notes,
        isActive: !supplier.isActive,
      });
      await loadSuppliers();
    } catch (err) {
      console.error("Toggle supplier failed", err);
      setError("Durum güncellenemedi.");
    }
  };

  return (
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_auto_auto_1fr]">
      <div className="mb-8 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Tedarikçiler</h2>
                <Button
          onClick={() => {
            setShowForm((prev) => !prev);
            if (showForm) {
              setForm(emptyForm);
              setEditingId(null);
            }
          }}
        >
          {showForm ? (
            <>
              <X className="size-4 mr-2" />
              Formu Kapat
            </>
          ) : (
            <>
              <Plus className="size-4 mr-2" />
              Yeni Tedarikçi
            </>
          )}
        </Button>
      </div>

      {showForm && (
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900">
              {editingId ? "Tedarikçi Düzenle" : "Yeni Tedarikçi"}
            </h3>
            {editingId && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                }}
              >
                Yeni Kayıt Oluştur
              </Button>
            )}
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="supplier-name">Ad</Label>
              <Input
                id="supplier-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                placeholder="Örn. ACME Endüstri"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="supplier-contact">İrtibat</Label>
              <Input
                id="supplier-contact"
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                placeholder="İrtibat kişisi"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="supplier-phone">Telefon</Label>
              <Input
                id="supplier-phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+90 ..."
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="supplier-email">E-posta</Label>
              <Input
                id="supplier-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="ornek@firma.com"
              />
            </div>
            <div className="grid gap-2 md:col-span-2">
              <Label htmlFor="supplier-address">Adres</Label>
              <Input
                id="supplier-address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Adres"
              />
            </div>
            <div className="grid gap-2 md:col-span-2">
              <Label htmlFor="supplier-notes">Notlar</Label>
              <Input
                id="supplier-notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Özel not"
              />
            </div>
            <div className="flex items-center gap-3">
              <Switch
                id="supplier-active"
                checked={form.isActive}
                onCheckedChange={(checked) => setForm({ ...form, isActive: checked })}
              />
              <Label htmlFor="supplier-active">Aktif</Label>
            </div>
            <div className="md:col-span-2 flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setForm(emptyForm)}>
                Temizle
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Kaydediliyor..." : editingId ? "Güncelle" : "Ekle"}
              </Button>
            </div>
          </form>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm h-[calc(100%-280px)] min-h-[320px] flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Input
              placeholder="Ara..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-64"
            />
            <span className="text-xs text-slate-500">{filtered.length} kayıt</span>
          </div>
          <div className="text-xs text-slate-500">
            {loading ? "Yükleniyor..." : "Güncel liste"}
          </div>
        </div>
        <div className="overflow-auto rounded-lg border border-slate-200">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ad</TableHead>
                <TableHead>İrtibat</TableHead>
                <TableHead>Telefon</TableHead>
                <TableHead>E-posta</TableHead>
                <TableHead className="text-center">Aktif</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((supplier) => (
                <TableRow key={supplier.supplierId}>
                  <TableCell className="font-semibold text-slate-900">{supplier.name}</TableCell>
                  <TableCell>{supplier.contactName ?? "—"}</TableCell>
                  <TableCell>{supplier.phone ?? "—"}</TableCell>
                  <TableCell>{supplier.email ?? "—"}</TableCell>
                  <TableCell className="text-center">
                    <Switch
                      checked={supplier.isActive}
                      onCheckedChange={() => void handleToggleActive(supplier)}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingId(supplier.supplierId);
                        setForm({
                          name: supplier.name,
                          contactName: supplier.contactName ?? "",
                          phone: supplier.phone ?? "",
                          email: supplier.email ?? "",
                          address: supplier.address ?? "",
                          notes: supplier.notes ?? "",
                          isActive: supplier.isActive,
                        });
                        setShowForm(true);
                      }}
                    >
                      Düzenle
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-sm text-slate-500">
                    Kayıt bulunamadı.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
};
