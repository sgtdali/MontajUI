import { useEffect, useMemo, useState } from 'react';
import type { EquipmentItem, InventoryActionPayload, InventoryOperationResult } from './EquipmentList';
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
import apiClient, { API_BASE_URL } from '../../apiConfig';

type InventoryActionType = InventoryActionPayload['action'];
type AssignmentPreview = {
  assignmentId: number;
  itemId: number;
  itemName: string;
  itemCode: string;
  quantityRemaining: number;
  assignedAt: string;
};
type LocationOption = {
  locationId: number;
  name: string;
  code?: string | null;
};

type StockOverviewItem = {
  itemId: number;
  totalOnHand: number;
};

type StockOverviewResponse = {
  items: StockOverviewItem[];
};

type ReturnSelection = {
  quantity: string;
  locationId: string;
};

type SharedNetworkImageProps = {
  sku: string;
  alt: string;
  className?: string;
};

// backend URL'ini sku'dan üret
const buildEquipmentImageUrl = (sku: string) => {
  const cleanSku = sku.trim();
  const base = API_BASE_URL.replace(/\/+$/, ''); // sonda / varsa temizle
  return `${base}/api/EquipmentImages/${encodeURIComponent(cleanSku)}`;
};

const SharedNetworkImage = ({
  sku,
  alt,
  className = '',
}: SharedNetworkImageProps) => {
  const [hasError, setHasError] = useState(false);

  if (!sku || hasError) {
    // hata olursa basit bir placeholder gösterebiliriz
    return (
      <div
        className={`flex h-full w-full items-center justify-center bg-slate-100 text-[10px] text-slate-400 ${className}`}
      >
        Görsel yok
      </div>
    );
  }

  const src = buildEquipmentImageUrl(sku);

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setHasError(true)}
    />
  );
};

interface Props {
  items: EquipmentItem[];
  onInventoryAction: (payload: InventoryActionPayload) => Promise<InventoryOperationResult | null>;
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
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [locationsLoading, setLocationsLoading] = useState(false);
  const [locationsError, setLocationsError] = useState<string | null>(null);
  const [selectedLocationId, setSelectedLocationId] = useState<string>('');
  const [returnSelections, setReturnSelections] = useState<Record<number, ReturnSelection>>({});
  const [calibrationAlert, setCalibrationAlert] = useState<{ statusLabel?: string; message: string } | null>(null);
  const [locationStockCache, setLocationStockCache] = useState<Record<number, Record<number, number>>>({});
  const [locationStockLoading, setLocationStockLoading] = useState(false);
  const [locationStockError, setLocationStockError] = useState<string | null>(null);
  const selectedItem = useMemo(
    () => items.find((item) => String(item.equipmentItemID) === selectedItemId),
    [items, selectedItemId],
  );
  const selectedPersonnel = useMemo(
    () => personnelList?.find((person) => String(person.personnelId) === selectedPersonnelId),
    [personnelList, selectedPersonnelId],
  );
  useEffect(() => {
    setReturnSelections({});
  }, [selectedPersonnelId, action]);

  const assignmentVisuals = useMemo(
    () =>
      assignments
        .map((assignment) => {
          const item = items.find((item) => item.equipmentItemID === assignment.itemId);
          if (!item) {
            return null;
          }
          return { assignment, item };
        })
        .filter(
          (entry): entry is { assignment: AssignmentPreview; item: EquipmentItem } =>
            Boolean(entry),
        ),
    [assignments, items],
  );
  
  const featuredItems = useMemo(() => {
    const sorted = [...items];
    sorted.sort((a, b) => (b.stok ?? 0) - (a.stok ?? 0));
    return sorted.slice(0, 6);
  }, [items]);
  const requiresPersonnel =
    action === 'OUT' ||
    action === 'IN' ||
    ((action === 'SCRAP' || action === 'LOST') && adjustmentMode === 'person');
  const requiresWarehouseLocation =
    action === 'OUT' ||
    action === 'IN' ||
    ((action === 'SCRAP' || action === 'LOST') && adjustmentMode === 'warehouse');
  const isWarehouseRemovalAction = requiresWarehouseLocation && action !== 'IN';
  const numericSelectedLocationId = useMemo(() => {
    if (!selectedLocationId) {
      return null;
    }
    const value = Number(selectedLocationId);
    return Number.isNaN(value) ? null : value;
  }, [selectedLocationId]);
  const activeLocationStocks =
    numericSelectedLocationId != null ? locationStockCache[numericSelectedLocationId] : undefined;
  const selectedItemLocationStock =
    selectedItem && activeLocationStocks ? activeLocationStocks[selectedItem.equipmentItemID] ?? 0 : undefined;
  const canSubmitWarehouseAction =
    !isWarehouseRemovalAction ||
    numericSelectedLocationId == null ||
    (!!activeLocationStocks && !locationStockLoading && !locationStockError);
  const isSubmitDisabled = isWarehouseRemovalAction && !canSubmitWarehouseAction;
  const useAssignedItemsForMaterial =
    action === 'IN' || ((action === 'SCRAP' || action === 'LOST') && adjustmentMode === 'person');
  const availableAssignedItemIds = useMemo(
    () => new Set(assignments.map((assignment) => assignment.itemId)),
    [assignments],
  );
  const availableItems = useMemo(() => {
    if (!useAssignedItemsForMaterial) {
      return items;
    }
    return items.filter((item) => availableAssignedItemIds.has(item.equipmentItemID));
  }, [items, useAssignedItemsForMaterial, availableAssignedItemIds]);
  const availableItemIds = useMemo(
    () => new Set(availableItems.map((item) => item.equipmentItemID)),
    [availableItems],
  );
  const materialSelectPlaceholder = useAssignedItemsForMaterial
    ? 'Zimmetli malzeme seçin'
    : 'Bir malzeme seçin';
  const handleVisualCardClick = (assignment: AssignmentPreview) => {
    if (action === 'IN') {
      toggleReturnSelection(assignment);
    }
  };

  const toggleReturnSelection = (assignment: AssignmentPreview) => {
    setReturnSelections((prev) => {
      const existing = prev[assignment.assignmentId];
      if (existing) {
        const next = { ...prev };
        delete next[assignment.assignmentId];
        return next;
      }
      const defaultLocationId =
        selectedLocationId || (locations[0] ? String(locations[0].locationId) : '');
      return {
        ...prev,
        [assignment.assignmentId]: {
          quantity: '1',
          locationId: defaultLocationId,
        },
      };
    });
  };
  const updateReturnQuantity = (assignmentId: number, value: string) => {
    setReturnSelections((prev) => {
      if (!prev[assignmentId]) {
        return prev;
      }
      return {
        ...prev,
        [assignmentId]: {
          ...prev[assignmentId],
          quantity: value,
        },
      };
    });
  };
  const updateReturnLocation = (assignmentId: number, value: string) => {
    setReturnSelections((prev) => {
      if (!prev[assignmentId]) {
        return prev;
      }
      return {
        ...prev,
        [assignmentId]: {
          ...prev[assignmentId],
          locationId: value,
        },
      };
    });
  };
  const resolveCalibrationLabel = (status?: string | null) => {
    switch ((status ?? '').toUpperCase()) {
      case 'OVERDUE':
        return 'Kalibrasyon Gecikmiş';
      case 'DUESOON':
        return 'Kalibrasyon Yaklaşıyor';
      case 'UNKNOWN':
        return 'Kalibrasyon Bilgisi Eksik';
      case 'OK':
        return 'Kalibrasyon Güncel';
      default:
        return 'Kalibrasyon Uyarısı';
    }
  };
  useEffect(() => {
    if (!useAssignedItemsForMaterial) {
      return;
    }
    if (!selectedItemId) {
      return;
    }
    const currentItemId = Number(selectedItemId);
    if (Number.isNaN(currentItemId)) {
      return;
    }
    if (!availableItemIds.has(currentItemId)) {
      setSelectedItemId('');
    }
  }, [useAssignedItemsForMaterial, selectedItemId, availableItemIds]);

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
  useEffect(() => {
    let isMounted = true;
    const loadLocations = async () => {
      try {
        setLocationsLoading(true);
        setLocationsError(null);
        const response = await apiClient.get<LocationOption[]>('/api/inventory/locations');
        if (!isMounted) {
          return;
        }
        setLocations(response.data);
      } catch (err) {
        if (isMounted) {
          console.error('Lokasyonlar yüklenemedi', err);
          setLocations([]);
          setLocationsError('Lokasyonlar yüklenemedi.');
        }
      } finally {
        if (isMounted) {
          setLocationsLoading(false);
        }
      }
    };
    void loadLocations();
    return () => {
      isMounted = false;
    };
  }, []);
  useEffect(() => {
    if (!selectedLocationId && locations.length > 0) {
      setSelectedLocationId(String(locations[0].locationId));
    }
  }, [locations, selectedLocationId]);
  useEffect(() => {
    if (!isWarehouseRemovalAction) {
      return;
    }
    if (!numericSelectedLocationId) {
      return;
    }
    if (activeLocationStocks) {
      return;
    }
    let cancelled = false;
    setLocationStockLoading(true);
    setLocationStockError(null);
    apiClient
      .get<StockOverviewResponse>('/api/inventory/reports/stock-overview', {
        params: { locationId: numericSelectedLocationId },
      })
      .then((response) => {
        if (cancelled) {
          return;
        }
        const stockMap = response.data.items.reduce<Record<number, number>>((acc, item) => {
          acc[item.itemId] = item.totalOnHand ?? 0;
          return acc;
        }, {});
        setLocationStockCache((prev) => ({
          ...prev,
          [numericSelectedLocationId]: stockMap,
        }));
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Lokasyon stok bilgisi yüklenemedi', err);
          setLocationStockError('Lokasyon stok bilgisi alınamadı.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLocationStockLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isWarehouseRemovalAction, numericSelectedLocationId, activeLocationStocks, locationStockCache]);
  const resetForm = () => {
    setQuantity('');
    setNote('');
    setSelectedItemId('');
    setReturnSelections({});
  };
  const handleRefreshLocationStock = () => {
    if (!numericSelectedLocationId) {
      return;
    }
    setLocationStockError(null);
    setLocationStockCache((prev) => {
      const next = { ...prev };
      delete next[numericSelectedLocationId];
      return next;
    });
  };
  const handleActionChange = (next: InventoryActionType) => {
    setAction(next);
    if (next === 'SCRAP' || next === 'LOST') {
      setAdjustmentMode('warehouse');
    } else {
      setAdjustmentMode('person');
    }
    setCalibrationAlert(null);
  };
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (action === 'IN') {
      if (requiresPersonnel && !selectedPersonnelId) {
        alert('Lütfen personel seçin.');
        return;
      }
      const selections = Object.entries(returnSelections)
        .map(([assignmentId, selection]) => {
          const assignmentIdNumber = Number(assignmentId);
          if (Number.isNaN(assignmentIdNumber)) {
            return null;
          }
          const assignment = assignments.find(
            (item) => item.assignmentId === assignmentIdNumber,
          );
          if (!assignment) {
            return null;
          }
          return { assignment, selection };
        })
        .filter((entry): entry is { assignment: AssignmentPreview; selection: ReturnSelection } => Boolean(entry));
      if (selections.length === 0) {
        alert('İade edilecek malzeme seçin.');
        return;
      }
      for (const { assignment, selection } of selections) {
        const quantityValue = Number(selection.quantity);
        if (
          Number.isNaN(quantityValue) ||
          quantityValue <= 0 ||
          quantityValue > assignment.quantityRemaining
        ) {
          alert('Geçerli miktar girin.');
          return;
        }
        if (!selection.locationId) {
          alert('Her malzeme için lokasyon seçin.');
          return;
        }
      }
      let warningResult: InventoryOperationResult | null = null;
      for (const { assignment, selection } of selections) {
        const payload: InventoryActionPayload = {
          action: 'IN',
          itemId: assignment.itemId,
          personnelId: Number(selectedPersonnelId),
          quantity: Number(selection.quantity),
          note: note.trim() || undefined,
          performedBy: authUser?.username,
          locationId: Number(selection.locationId),
        };
        const result = await onInventoryAction(payload);
        if (!result) {
          return;
        }
        if (result.calibrationWarning) {
          warningResult = result;
        }
      }
      if (warningResult) {
        setCalibrationAlert({
          statusLabel: resolveCalibrationLabel(warningResult.calibrationStatus),
          message:
            warningResult.calibrationWarningMessage ??
            'Kalibrasyon ile ilgili bir uyarı bulunuyor.',
        });
      } else {
        setCalibrationAlert(null);
      }
      resetForm();
      return;
    }
    const parsedQuantity = Number(quantity);
    if (requiresWarehouseLocation && !selectedLocationId) {
      alert('Lütfen bir lokasyon seçin.');
      return;
    }
    if (!selectedItemId || Number.isNaN(parsedQuantity) || parsedQuantity <= 0) {
      alert('Lütfen malzeme ve miktar seçin.');
      return;
    }
    if (requiresPersonnel && !selectedPersonnelId) {
      alert('L�tfen personel se�in.');
      return;
    }
    if (isWarehouseRemovalAction && !canSubmitWarehouseAction) {
      alert('Lokasyon stok bilgisi y�klenmeden i�lem yap�lamaz.');
      return;
    }
    if (
      isWarehouseRemovalAction &&
      selectedItem &&
      typeof selectedItemLocationStock === 'number' &&
      parsedQuantity > selectedItemLocationStock
    ) {
      alert(
        `Se�ilen lokasyonda yeterli stok yok. Maksimum ${selectedItemLocationStock} adet ��k�� yap�labilir.`,
      );
      return;
    }
    const locationIdValue =
      requiresWarehouseLocation && selectedLocationId
        ? Number(selectedLocationId)
        : undefined;
    const payload: InventoryActionPayload =
      action === 'OUT'
        ? {
            action,
            itemId: Number(selectedItemId),
            personnelId: Number(selectedPersonnelId),
            quantity: parsedQuantity,
            note: note.trim() || undefined,
            performedBy: authUser?.username,
            locationId: locationIdValue,
          }
        : {
            action,
            itemId: Number(selectedItemId),
            quantity: parsedQuantity,
            personnelId:
              adjustmentMode === 'person' ? Number(selectedPersonnelId) : undefined,
            note: note.trim() || undefined,
            performedBy: authUser?.username,
            locationId: locationIdValue,
          };
    const result = await onInventoryAction(payload);
    if (!result) {
      return;
    }
    if (result?.calibrationWarning) {
      setCalibrationAlert({
        statusLabel: resolveCalibrationLabel(result.calibrationStatus),
        message:
          result.calibrationWarningMessage ??
          'Kalibrasyon ile ilgili bir uyarı bulunuyor.',
      });
    } else {
      setCalibrationAlert(null);
    }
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
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_1fr]">
      <div className='mb-8'>
        <h2 className="text-slate-900 text-2xl font-bold">Hızlı Envanter İşlemleri</h2>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 h-full !mb-6 ">
        <Card className="mb-8 h-full " >
          <CardContent className="space-y-4 !pt-6 h-full">
            <form onSubmit={handleSubmit} className="space-y-5">
              {calibrationAlert && (
                <div className="rounded-lg border border-amber-400 bg-amber-50 p-4 text-sm text-amber-900">
                  <div className="flex flex-wrap items-center gap-2 font-semibold">
                    <AlertTriangle className="size-4" />
                    Kalibrasyon Uyarısı
                    {calibrationAlert.statusLabel && (
                      <Badge variant="outline" className="border-amber-400 text-amber-900">
                        {calibrationAlert.statusLabel}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-amber-900">{calibrationAlert.message}</p>
                </div>
              )}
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
                          <div className="space-y-2 max-h-60 overflow-y-auto">
                            {assignments.map((assignment) => {
                              const selection = returnSelections[assignment.assignmentId];
                              const isSelected = Boolean(selection);
                              return (
                                <div
                                  key={assignment.assignmentId}
                                  className={`rounded-md border px-3 py-2 ${
                                    action === 'IN'
                                      ? isSelected
                                        ? 'border-emerald-400 bg-emerald-50'
                                        : 'border-slate-200 bg-white'
                                      : 'border-slate-200 bg-white'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="space-y-1">
                                      <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                                        <span>{assignment.itemName}</span>
                                        <span className="text-destructive">&nbsp; • {assignment.quantityRemaining} adet</span>
                                      </div>
                                      <p className="text-xs text-slate-500">
                                        {assignment.itemCode} • {assignment.assignedAt}
                                      </p>
                                    </div>
                                    {action === 'IN' && (
                                      <label
                                        className="flex items-center gap-2 text-sm font-semibold text-slate-700"
                                        onClick={(event) => event.stopPropagation()}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={isSelected}
                                          onChange={() => toggleReturnSelection(assignment)}
                                          className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                        />
                                        İade et
                                      </label>
                                    )}
                                  </div>
                                  {action === 'IN' && isSelected && (
                                    <div
                                      className="mt-3 grid gap-3 sm:grid-cols-2"
                                      onClick={(event) => event.stopPropagation()}
                                    >
                                      <div className="space-y-2">
                                        <Label htmlFor={`return-quantity-${assignment.assignmentId}`}>
                                          Miktar
                                        </Label>
                                        <Input
                                          id={`return-quantity-${assignment.assignmentId}`}
                                          type="number"
                                          min="1"
                                          max={assignment.quantityRemaining}
                                          step="1"
                                          value={selection?.quantity ?? ''}
                                          onClick={(event) => event.stopPropagation()}
                                          onChange={(event) =>
                                            updateReturnQuantity(assignment.assignmentId, event.target.value)
                                          }
                                        />
                                      </div>
                                      <div className="space-y-2">
                                        <Label htmlFor={`return-location-${assignment.assignmentId}`}>
                                          Lokasyon
                                        </Label>
                                        <Select
                                          value={selection?.locationId ?? ''}
                                          onValueChange={(value) =>
                                            updateReturnLocation(assignment.assignmentId, value)
                                          }
                                          disabled={locationsLoading || locations.length === 0}
                                        >
                                          <SelectTrigger
                                            id={`return-location-${assignment.assignmentId}`}
                                            onClick={(event) => event.stopPropagation()}
                                          >
                                            <SelectValue
                                              placeholder={
                                                locationsLoading
                                                  ? 'Lokasyonlar yükleniyor...'
                                                  : 'Lokasyon seçin'
                                              }
                                            />
                                          </SelectTrigger>
                                          <SelectContent>
                                            {locations.map((location) => (
                                              <SelectItem
                                                key={location.locationId}
                                                value={String(location.locationId)}
                                              >
                                                {location.name}
                                                {location.code ? ` (${location.code})` : ''}
                                              </SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      {locationsError && action === 'IN' && (
                        <p className="mt-2 text-xs text-destructive">{locationsError}</p>
                      )}
                  </div>
                )}
                </div>
              )}
              {action !== 'IN' && (
                <div className="space-y-2">
                  <Label htmlFor="product">Malzeme</Label>
                  <Select value={selectedItemId} onValueChange={setSelectedItemId}>
                    <SelectTrigger id="product">
                      <SelectValue placeholder={materialSelectPlaceholder} />
                    </SelectTrigger>
                    <SelectContent>
                      {availableItems.map((item) => (
                        <SelectItem
                          key={item.equipmentItemID}
                          value={String(item.equipmentItemID)}
                        >
                          {item.kalemTanim} ({item.kalemNo})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {useAssignedItemsForMaterial && availableItems.length === 0 && (
                    <p className="text-xs text-slate-500">
                      Seçilen personelin zimmetli malzemesi bulunamadı.
                    </p>
                  )}
                </div>
              )}
              {requiresWarehouseLocation && action !== 'IN' && (
                <div className="space-y-2">
                  <Label htmlFor="location">Lokasyon</Label>
                  <Select
                    value={selectedLocationId}
                    onValueChange={setSelectedLocationId}
                    disabled={locationsLoading || locations.length === 0}
                  >
                    <SelectTrigger id="location">
                      <SelectValue
                        placeholder={
                          locationsLoading
                            ? 'Lokasyonlar yükleniyor...'
                            : 'Lokasyon seçin'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {locations.map((location) => (
                        <SelectItem
                          key={location.locationId}
                          value={String(location.locationId)}
                        >
                          {location.name}
                          {location.code ? ` (${location.code})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {isWarehouseRemovalAction && (
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>
                        {locationStockLoading
                          ? 'Lokasyon sto�u y�kleniyor...'
                          : locationStockError
                              ? 'Stok bilgisi al�namad�.'
                              : selectedItem
                                  ? `Se�ilen lokasyonda ${selectedItemLocationStock ?? 0} adet var`
                                  : 'Lokasyon sto�u haz�r.'}
                      </span>
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        onClick={handleRefreshLocationStock}
                        disabled={!numericSelectedLocationId || locationStockLoading}
                      >
                        Yenile
                      </Button>
                    </div>
                  )}
                  {locationsError && (
                    <p className="text-sm text-destructive">{locationsError}</p>
                  )}
                  {locationStockError && (
                    <p className="text-xs text-destructive">{locationStockError}</p>
                  )}
                </div>
              )}
              {action !== 'IN' ? (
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
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="note">{noteLabel}</Label>
                  <Textarea
                    id="note"
                    rows={2}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                  />
                </div>
              )}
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
                  {isWarehouseRemovalAction && numericSelectedLocationId != null && (
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-slate-600">Se�ilen Lokasyon Sto�u</span>
                      <Badge variant="outline">
                        {locationStockLoading || !activeLocationStocks
                          ? '---'
                          : `${selectedItemLocationStock ?? 0} adet`}
                      </Badge>
                    </div>
                  )}
                </div>
              )}
              <Button type="submit" className="w-full" disabled={isSubmitDisabled}>
                {actionLabels[action]}
              </Button>
            </form>
          </CardContent>
        </Card>
        
        <Card className="bg-slate-50">
          <CardHeader>
            <CardTitle>
              {action === 'IN' && selectedPersonnel ? (
                <>
                  Takımhane Görselleri •{' '}
                  <span className="text-destructive">{selectedPersonnel.fullName}</span>{' '}
                  Zimmetleri
                </>
              ) : (
                'Takımhane Görselleri'
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {action === 'IN' ? (
              selectedPersonnel ? (
                assignmentVisuals.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    Seçilen personel için zimmetli görsel bulunamadı.
                  </p>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {assignmentVisuals.map(({ assignment, item }) => {
                        const sku = item.kalemNo?.trim() ?? '';
                        const visualSelection = returnSelections[assignment.assignmentId];
                        const visualSelected = Boolean(visualSelection);
                        return (
                        <div
                          key={assignment.assignmentId}
                          className={`flex flex-col overflow-hidden rounded-lg border shadow-sm ${
                            visualSelected
                              ? 'border-sky-500 bg-slate-50 ring-2 ring-sky-200'
                              : 'border-slate-200 bg-white'
                          } ${action === 'IN' ? 'cursor-pointer' : ''}`}
                          onClick={() => handleVisualCardClick(assignment)}
                        >
                          <div className="h-32 w-full bg-slate-100">
                            {sku ? (
                              <SharedNetworkImage
                                sku={sku}
                                alt={item.kalemTanim ? `${item.kalemTanim} görseli` : `${sku} görseli`}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                                SKU tanımlı değil
                              </div>
                            )}
                          </div>
                          <div className="space-y-1 px-3 py-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                              {sku || 'SKU yok'}
                            </p>
                            <p className="text-sm font-medium text-slate-900">
                              {assignment.itemName}
                            </p>
                            <p className="text-xs text-slate-500">
                              {assignment.quantityRemaining} adet zimmetli
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                <p className="text-sm text-slate-600">İade işlemi için personel seçin.</p>
              )
            ) : (
              <>
                <p className="text-sm text-slate-600">
                  Malzeme görsellerini ortak sunucudaki paylaşılan klasörden alıyoruz; SKU'ya karşılık
                  gelen PNG/JPG dosyaları göstermeye çalışıyoruz. Tarayıcınızın sunucuya erişimi yoksa
                  görseller yüklenmeyebilir.
                </p>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {featuredItems.length === 0 ? (
                    <p className="text-sm text-slate-600">
                      Stokta malzeme bulunamadı veya SKU tanımlı değil.
                    </p>
                  ) : (
                    featuredItems.map((item) => {
                      const sku = item.kalemNo?.trim() ?? '';
                      return (
                        <div
                          key={item.equipmentItemID}
                          className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"
                        >
                          <div className="h-32 w-full bg-slate-100">
                            {sku ? (
                              <SharedNetworkImage
                                sku={sku}
                                alt={item.kalemTanim ? `${item.kalemTanim} görseli` : `${sku} görseli`}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                                SKU tanımlı değil
                              </div>
                            )}
                          </div>
                          <div className="space-y-1 px-3 py-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                              {sku || 'SKU yok'}
                            </p>
                            <p className="text-sm font-medium text-slate-900">
                              {item.kalemTanim}
                            </p>
                            <p className="text-xs text-slate-500">
                              Stok: {(item.stok ?? 0).toLocaleString('tr-TR')} adet
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
