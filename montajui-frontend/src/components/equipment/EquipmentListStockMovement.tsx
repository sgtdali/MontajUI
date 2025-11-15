import { useEffect, useMemo, useState } from 'react';
import type { EquipmentItem, InventoryActionPayload } from './EquipmentList';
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
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { useAuth } from '../../context/AuthContext';
import { usePersonnelList } from '../../hooks/usePersonnelData';
import apiClient from '../../apiConfig';

type InventoryActionType = InventoryActionPayload['action'];

type AssignmentPreview = {
  assignmentId: number;
  itemId: number;
  itemName: string;
  itemCode: string;
  quantityRemaining: number;
  assignedAt: string;
};

interface Props {
  items: EquipmentItem[];
  onInventoryAction: (payload: InventoryActionPayload) => Promise<void>;
}

export default function EquipmentListStockMovement({ items, onInventoryAction }: Props) {
  const { user: authUser } = useAuth();
  const personnelQuery = useMemo(() => ({ employmentStatus: 'Active' }), []);
  const { data: personnelList } = usePersonnelList(personnelQuery);

  const [action, setAction] = useState<InventoryActionType>('OUT');
  const [adjustmentMode, setAdjustmentMode] = useState<'warehouse' | 'person'>('person');
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [selectedPersonnelId, setSelectedPersonnelId] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [assignments, setAssignments] = useState<AssignmentPreview[]>([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);

  const selectedItem = useMemo(
    () => items.find((item) => String(item.equipmentItemID) === selectedItemId),
    [items, selectedItemId],
  );

  const selectedPersonnel = useMemo(
    () => personnelList?.find((person) => String(person.personnelId) === selectedPersonnelId),
    [personnelList, selectedPersonnelId],
  );

  const requiresPersonnel =
    action === 'OUT' ||
    action === 'IN' ||
    ((action === 'SCRAP' || action === 'LOST') && adjustmentMode === 'person');

  useEffect(() => {
    if (!requiresPersonnel || !selectedPersonnelId) {
      setAssignments([]);
      return;
    }

    let cancelled = false;
    setAssignmentsLoading(true);

    apiClient
      .get<Array<{
        assignmentId: number;
        itemId: number;
        itemName: string;
        itemCode: string;
        quantityRemaining: number;
        assignedAt: string;
      }>>('/api/inventory/assignments', {
        params: {
          personnelId: Number(selectedPersonnelId),
          activeOnly: true,
        },
      })
      .then((response) => {
        if (cancelled) {
          return;
        }
        const mapped: AssignmentPreview[] = response.data.map((dto) => ({
          assignmentId: dto.assignmentId,
          itemId: dto.itemId,
          itemName: dto.itemName,
          itemCode: dto.itemCode,
          quantityRemaining: dto.quantityRemaining,
          assignedAt: new Date(dto.assignedAt).toLocaleDateString('tr-TR'),
        }));
        setAssignments(mapped);
      })
      .catch(() => {
        if (!cancelled) {
          setAssignments([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setAssignmentsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [requiresPersonnel, selectedPersonnelId]);

  const resetForm = () => {
    setQuantity('');
    setNote('');
    setSelectedItemId('');
  };

  const handleActionChange = (next: InventoryActionType) => {
    setAction(next);
    if (next === 'SCRAP' || next === 'LOST') {
      setAdjustmentMode('warehouse');
    } else {
      setAdjustmentMode('person');
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsedQuantity = Number(quantity);
    if (!selectedItemId || Number.isNaN(parsedQuantity) || parsedQuantity <= 0) {
      alert('Lütfen malzeme ve miktar seçin.');
      return;
    }
    if (requiresPersonnel && !selectedPersonnelId) {
      alert('Lütfen personel seçin.');
      return;
    }

    const payload: InventoryActionPayload =
      action === 'OUT' || action === 'IN'
        ? {
            action,
            itemId: Number(selectedItemId),
            personnelId: Number(selectedPersonnelId),
            quantity: parsedQuantity,
            note: note.trim() || undefined,
            performedBy: authUser?.username,
          }
        : {
            action,
            itemId: Number(selectedItemId),
            quantity: parsedQuantity,
            personnelId:
              adjustmentMode === 'person' ? Number(selectedPersonnelId) : undefined,
            note: note.trim() || undefined,
            performedBy: authUser?.username,
          };

    await onInventoryAction(payload);
    resetForm();
  };

  const actionLabels: Record<InventoryActionType, string> = {
    OUT: 'Zimmetle',
    IN: 'İade Al',
    SCRAP: 'Hurda Kaydet',
    LOST: 'Kayıp Kaydet',
  };

  const noteLabel =
    action === 'SCRAP'
      ? 'Hurda Açıklaması'
      : action === 'LOST'
        ? 'Kayıp Açıklaması'
        : 'Not / Açıklama';

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="mb-1 text-slate-900 text-xl font-bold">Hızlı Envanter İşlemleri</h2>
        <p className="text-slate-600">
          Zimmet, iade, hurda ve kayıp işlemlerini tek ekrandan yönetin.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Yeni İşlem</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Button
                  type="button"
                  variant={action === 'OUT' ? 'default' : 'outline'}
                  className="w-full"
                  onClick={() => handleActionChange('OUT')}
                >
                  <ArrowUpFromLine className="mr-2 size-4" />
                  Zimmet
                </Button>
                <Button
                  type="button"
                  variant={action === 'IN' ? 'default' : 'outline'}
                  className="w-full"
                  onClick={() => handleActionChange('IN')}
                >
                  <ArrowDownToLine className="mr-2 size-4" />
                  İade
                </Button>
                <Button
                  type="button"
                  variant={action === 'SCRAP' ? 'default' : 'outline'}
                  className="w-full"
                  onClick={() => handleActionChange('SCRAP')}
                >
                  <Trash2 className="mr-2 size-4" />
                  Hurda
                </Button>
                <Button
                  type="button"
                  variant={action === 'LOST' ? 'default' : 'outline'}
                  className="w-full"
                  onClick={() => handleActionChange('LOST')}
                >
                  <AlertTriangle className="mr-2 size-4" />
                  Kayıp
                </Button>
              </div>

              {(action === 'SCRAP' || action === 'LOST') && (
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant={adjustmentMode === 'warehouse' ? 'default' : 'outline'}
                    onClick={() => setAdjustmentMode('warehouse')}
                  >
                    Depodan
                  </Button>
                  <Button
                    type="button"
                    variant={adjustmentMode === 'person' ? 'default' : 'outline'}
                    onClick={() => setAdjustmentMode('person')}
                  >
                    Personelden
                  </Button>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="product">Malzeme</Label>
                <Select value={selectedItemId} onValueChange={setSelectedItemId}>
                  <SelectTrigger id="product">
                    <SelectValue placeholder="Bir malzeme seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    {items.map((item) => (
                      <SelectItem
                        key={item.equipmentItemID}
                        value={String(item.equipmentItemID)}
                      >
                        {item.kalemTanim} ({item.kalemNo})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {requiresPersonnel && (
                <div className="space-y-2">
                  <Label htmlFor="personnel">Personel</Label>
                  <Select
                    value={selectedPersonnelId}
                    onValueChange={setSelectedPersonnelId}
                  >
                    <SelectTrigger id="personnel">
                      <SelectValue placeholder="Personel seçin" />
                    </SelectTrigger>
                    <SelectContent>
                      {(personnelList ?? []).map((person) => (
                        <SelectItem
                          key={person.personnelId}
                          value={String(person.personnelId)}
                        >
                          {person.fullName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {requiresPersonnel && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                      {assignmentsLoading && <p>Zimmetler yükleniyor...</p>}
                      {!assignmentsLoading && assignments.length === 0 && (
                        <p>Aktif zimmet bulunamadı.</p>
                      )}
                      {!assignmentsLoading &&
                        assignments.length > 0 && (
                          <div className="space-y-2 max-h-40 overflow-y-auto">
                            {assignments.map((assignment) => (
                              <div
                                key={assignment.assignmentId}
                                className="rounded-md border border-slate-200 bg-white px-3 py-2"
                              >
                                <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                                  <span>{assignment.itemName}</span>
                                  <span>{assignment.quantityRemaining} adet</span>
                                </div>
                                <p className="text-xs text-slate-500">
                                  {assignment.itemCode} • {assignment.assignedAt}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="quantity">Miktar</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="note">{noteLabel}</Label>
                  <Textarea
                    id="note"
                    rows={2}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                  />
                </div>
              </div>

              {selectedItem && (
                <div className="rounded-lg bg-slate-50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Depo Stoğu</span>
                    <Badge variant={selectedItem.stok <= 25 ? 'destructive' : 'secondary'}>
                      {selectedItem.stok} adet
                    </Badge>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-slate-600">Aktif Zimmet</span>
                    <Badge variant="default">
                      {selectedItem.assignedQuantity ?? 0} adet
                    </Badge>
                  </div>
                </div>
              )}

              <Button type="submit" className="w-full">
                {actionLabels[action]}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="bg-slate-50">
          <CardHeader>
            <CardTitle>İpucu</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-600">
            <p>
              Zimmet veya iade işlemlerinde önce personeli seçin; aktif zimmetleri
              otomatik olarak listeliyoruz. Hurda ve kayıp işlemlerinde depodan mı yoksa
              personelden mi düşüleceğini seçebilirsiniz.
            </p>
            <p>
              Tüm işlemler, detaylı geçmiş ekranında otomatik olarak görüntülenir. Sağ
              taraftaki özet, seçtiğiniz malzemenin depo stokunu ve aktif zimmetlerini
              gösterir.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
