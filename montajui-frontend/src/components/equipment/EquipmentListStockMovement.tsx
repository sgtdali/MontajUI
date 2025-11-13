// src/components/inventory/EquipmentListStockMovement.tsx
import { useMemo, useState } from 'react';
import type { EquipmentItem } from './EquipmentList';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { ArrowDownToLine, ArrowUpFromLine, Package, Trash2 } from 'lucide-react';
import { Badge } from '../ui/badge';
import { useAuth } from '../../context/AuthContext';
import { usePersonnelList } from '../../hooks/usePersonnelData';

export type MovementType = 'entry' | 'exit' | 'scrap';

interface Props {
  items: EquipmentItem[];
  onStockMovement: (p: {
    productId: number;
    type: MovementType;
    quantity: number;
    reason: string;
    user: string;
  }) => void;
}

export default function EquipmentListStockMovement({
  items,
  onStockMovement,
}: Props) {
  const { user: authUser } = useAuth();
  const [movementType, setMovementType] = useState<MovementType>('entry');
  const [selectedId, setSelectedId] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [user, setUser] = useState<string>(authUser?.username ?? '');
  const [counterparty, setCounterparty] = useState('');

  const personnelQuery = useMemo(() => ({ employmentStatus: 'Active' }), []);
  const { data: personnelList } = usePersonnelList(personnelQuery);

  const filteredPersonnel = useMemo(() => {
    if (!personnelList) {
      return [];
    }
    const search = counterparty.trim().toLowerCase();
    if (!search) {
      return personnelList;
    }
    return personnelList.filter((personnel) =>
      personnel.fullName.toLowerCase().includes(search),
    );
  }, [counterparty, personnelList]);

  const selected = useMemo(
    () => items.find((i) => String(i.equipmentItemID) === selectedId),
    [items, selectedId],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(quantity, 10);
    if (!selectedId || !qty || qty <= 0 || !reason.trim() || !user.trim()) {
      alert('Lütfen tüm alanları doğru doldurun.');
      return;
    }
    onStockMovement({
      productId: Number(selectedId),
      type: movementType,
      quantity: qty,
      reason: reason.trim(),
      user: user.trim(),
    });
    setQuantity('');
    setReason('');
    setUser('');
    setCounterparty('');
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="mb-1 text-slate-900 text-xl font-bold">Stok Giriş / Çıkış / Hurda</h2>
        <p className="text-slate-600">Malzeme giriş, çıkış ve hurda işlemlerini yönetin</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Yeni İşlem Kaydı</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Button
                  type="button"
                  className={`w-full ${
                    movementType === 'entry'
                      ? 'bg-[#030213] text-white hover:bg-[#030213]/90'
                      : 'border bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                  onClick={() => setMovementType('entry')}
                >
                  <ArrowDownToLine className="mr-2 size-4" />
                  Giriş
                </Button>
                <Button
                  type="button"
                  className={`w-full ${
                    movementType === 'exit'
                      ? 'bg-[#030213] text-white hover:bg-[#030213]/90'
                      : 'border bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                  onClick={() => setMovementType('exit')}
                >
                  <ArrowUpFromLine className="mr-2 size-4" />
                  Çıkış
                </Button>
                <Button
                  type="button"
                  className={`w-full ${
                    movementType === 'scrap'
                      ? 'bg-[#030213] text-white hover:bg-[#030213]/90'
                      : 'border bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                  onClick={() => setMovementType('scrap')}
                >
                  <Trash2 className="mr-2 size-4" />
                  Hurda
                </Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="counterparty">
                  {movementType === 'entry'
                    ? 'Teslim Eden'
                    : movementType === 'exit'
                      ? 'Teslim Alan'
                      : 'İlgili Personel'}
                </Label>
                <Input
                  id="counterparty"
                  list="stock-personnel-list"
                  placeholder="Personel seçin..."
                  value={counterparty}
                  onChange={(event) => {
                    setCounterparty(event.target.value);
                  }}
                  className="focus:border-inventory-primary"
                />
                <datalist id="stock-personnel-list">
                  {filteredPersonnel.map((personnel) => (
                    <option key={personnel.personnelId} value={personnel.fullName} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-2">
                <Label htmlFor="product">Malzeme Seçin</Label>
                <Select value={selectedId} onValueChange={setSelectedId}>
                  <SelectTrigger id="product">
                    <SelectValue placeholder="Bir malzeme seçin..." />
                  </SelectTrigger>
                  <SelectContent>
                    {items.map((it) => (
                      <SelectItem key={it.equipmentItemID} value={String(it.equipmentItemID)}>
                        {it.kalemTanim} ({it.kalemNo}) - Mevcut: {it.stok ?? 0}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selected && (
                <div className="rounded-lg bg-slate-50 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-slate-600">Mevcut Stok:</span>
                    <Badge variant={(selected.stok ?? 0) <= 25 ? 'destructive' : 'default'}>
                      {selected.stok ?? 0} adet
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Kategori:</span>
                    <span className="text-slate-900">{selected.anaGrup ?? '-'}</span>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="qty">Miktar</Label>
                <Input
                  id="qty"
                  type="number"
                  min={1}
                  placeholder="Miktar girin..."
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reason">Açıklama / Sebep</Label>
                <Textarea
                  id="reason"
                  rows={3}
                  placeholder="Örn: Yeni tedarik, sarf/üretim tüketimi, iade, fire..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="user">İşlemi Yapan Kişi</Label>
                <Input
                  id="user"
                  placeholder="Ad Soyad"
                  value={user}
                  onChange={(e) => setUser(e.target.value)}
                  required
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-[#030213] text-white hover:bg-[#030213]/90"
              >
                {movementType === 'entry'
                  ? 'Stok Girişi Yap'
                  : movementType === 'exit'
                    ? 'Stok Çıkışı Yap'
                    : 'Hurda Kaydı Oluştur'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Sağ kart */}
        <Card>
          <CardHeader>
            <CardTitle>Hızlı Liste – Malzeme Stokları</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-[600px] space-y-3 overflow-y-auto">
              {items.map((it) => {
                const qty = it.stok ?? 0;
                const isLow = qty <= 25;
                const isCritical = qty < 12;
                return (
                  <div
                    key={it.equipmentItemID}
                    className="cursor-pointer rounded-lg bg-slate-50 p-4 transition-colors hover:bg-slate-100"
                    onClick={() => setSelectedId(String(it.equipmentItemID))}
                  >
                    <div className="mb-2 flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 text-slate-900">
                          <Package className="size-4" />
                          {it.kalemTanim}
                        </div>
                        <p className="mt-1 text-slate-600">SKU: {it.kalemNo}</p>
                      </div>
                      <Badge variant={isCritical ? 'destructive' : isLow ? 'secondary' : 'default'}>
                        {qty} adet
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>{it.anaGrup ?? '-'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
