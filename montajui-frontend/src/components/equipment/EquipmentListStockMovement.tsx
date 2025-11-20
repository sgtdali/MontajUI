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
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPreviewItems, setSelectedPreviewItems] = useState<EquipmentItem[]>([]);
  const [selectedCardIds, setSelectedCardIds] = useState<Set<number>>(() => new Set());
  const locationsByKey = useMemo(() => {
    const map: Record<string, LocationOption> = {};
    locations.forEach((loc) => {
      if (loc.name) {
        map[loc.name.toLowerCase()] = loc;
      }
      if (loc.code) {
        map[loc.code.toLowerCase()] = loc;
      }
    });
    return map;
  }, [locations]);
  const locationsById = useMemo(() => {
    const map: Record<number, LocationOption> = {};
    locations.forEach((loc) => {
      map[loc.locationId] = loc;
    });
    return map;
  }, [locations]);
  const formatLocationLabel = (location?: LocationOption | null) => {
    if (!location) {
      return '';
    }
    return location.code ? `${location.name} (${location.code})` : location.name;
  };
  const getItemLocationInfo = (item?: EquipmentItem) => {
    const key = (item?.lokasyon ?? '').trim().toLowerCase();
    const matchedLocation = key ? locationsByKey[key] : undefined;
    if (matchedLocation) {
      return {
        locationId: String(matchedLocation.locationId),
        label: formatLocationLabel(matchedLocation),
      };
    }
    const fallbackLocationId =
      selectedLocationId || (locations[0] ? String(locations[0].locationId) : '');
    const fallbackLocation =
      fallbackLocationId && !Number.isNaN(Number(fallbackLocationId))
        ? locationsById[Number(fallbackLocationId)]
        : undefined;
    return {
      locationId: fallbackLocationId,
      label: formatLocationLabel(fallbackLocation) || item?.lokasyon || 'Lokasyon tanimli degil',
    };
  };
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
  useEffect(() => {
    setSelectedPreviewItems([]);
    setSelectedCardIds(new Set());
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
  const personnelAssignmentsByItem = useMemo(
    () =>
      assignments.reduce<Record<number, number>>((acc, assignment) => {
        acc[assignment.itemId] =
          (acc[assignment.itemId] ?? 0) + (assignment.quantityRemaining ?? 0);
        return acc;
      }, {}),
    [assignments],
  );

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) {
      return items;
    }
    const query = searchQuery.toLowerCase();
    return items.filter(
      (item) =>
        (item.kalemTanim?.toLowerCase() ?? '').includes(query) ||
        (item.kalemNo?.toLowerCase() ?? '').includes(query),
    );
  }, [items, searchQuery]);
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
  const handleInventorySelection = (item: EquipmentItem) => {
    const stringId = String(item.equipmentItemID);
    if (action === 'IN') {
      setSelectedItemId(stringId);
      return;
    }
    setSelectedCardIds((prev) => {
      const next = new Set(prev);
      if (next.has(item.equipmentItemID)) {
        next.delete(item.equipmentItemID);
        setSelectedPreviewItems((prevItems) =>
          prevItems.filter((entry) => entry.equipmentItemID !== item.equipmentItemID),
        );
        setSelectedItemId((current) => (current === stringId ? '' : current));
      } else {
        next.add(item.equipmentItemID);
        setSelectedPreviewItems((prevItems) => {
          if (prevItems.some((entry) => entry.equipmentItemID === item.equipmentItemID)) {
            return prevItems;
          }
          return [...prevItems, item];
        });
        setSelectedItemId(stringId);
      }
      return next;
    });
  };

  const toggleReturnSelection = (assignment: AssignmentPreview) => {
    setReturnSelections((prev) => {
      const existing = prev[assignment.assignmentId];
      if (existing) {
        const next = { ...prev };
        delete next[assignment.assignmentId];
        return next;
      }
      const item = items.find((eq) => eq.equipmentItemID === assignment.itemId);
      const { locationId: defaultLocationId } = getItemLocationInfo(item);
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
  const resolveCalibrationLabel = (status?: string | null) => {
    switch ((status ?? '').toUpperCase()) {
      case 'OVERDUE':
        return 'Kalibrasyon Gecikmiþ';
      case 'DUESOON':
        return 'Kalibrasyon Yaklaþýyor';
      case 'UNKNOWN':
        return 'Kalibrasyon Bilgisi Eksik';
      case 'OK':
        return 'Kalibrasyon Güncel';
      default:
        return 'Kalibrasyon Uyarýsý';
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
          setLocationStockError('Lokasyon stok bilgisi alýnamadý.');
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
    setSelectedPreviewItems([]);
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
          const item = items.find((itm) => itm.equipmentItemID === assignment.itemId);
          const locationInfo = getItemLocationInfo(item);
          return { assignment, selection, locationInfo };
        })
        .filter(
          (
            entry,
          ): entry is {
            assignment: AssignmentPreview;
            selection: ReturnSelection;
            locationInfo: { locationId: string; label: string };
          } => Boolean(entry),
        );
      if (selections.length === 0) {
        alert('Ýade edilecek malzeme seçin.');
        return;
      }
      for (const { assignment, selection, locationInfo } of selections) {
        const quantityValue = Number(selection.quantity);
        if (
          Number.isNaN(quantityValue) ||
          quantityValue <= 0 ||
          quantityValue > assignment.quantityRemaining
        ) {
          alert('Gecerli miktar girin.');
          return;
        }
        const locationIdValue = selection.locationId || locationInfo.locationId;
        if (!locationIdValue) {
          alert('Her malzeme icin lokasyon bilgisi bulunamadi.');
          return;
        }
      }
      let warningResult: InventoryOperationResult | null = null;
      for (const { assignment, selection, locationInfo } of selections) {
        const locationIdValue = selection.locationId || locationInfo.locationId;
        const payload: InventoryActionPayload = {
          action: 'IN',
          itemId: assignment.itemId,
          personnelId: Number(selectedPersonnelId),
          quantity: Number(selection.quantity),
          note: note.trim() || undefined,
          performedBy: authUser?.username,
          locationId: locationIdValue ? Number(locationIdValue) : undefined,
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
            'Kalibrasyon ile ilgili bir uyarý bulunuyor.',
        });
      } else {
        setCalibrationAlert(null);
      }
      resetForm();
      return;
    }
    const parsedQuantity = Number(quantity);
    // Lokasyon seçimi kaldýrýldý, varsayýlan lokasyon kullanýlýyor
    if (requiresWarehouseLocation && !selectedLocationId && locations.length > 0) {
      // Eðer selectedLocationId henüz set edilmediyse (useEffect çalýþmadýysa), ilk lokasyonu seç
      setSelectedLocationId(String(locations[0].locationId));
    }
    if (!selectedItemId || Number.isNaN(parsedQuantity) || parsedQuantity <= 0) {
      alert('Lütfen malzeme ve miktar seçin.');
      return;
    }
    if (requiresPersonnel && !selectedPersonnelId) {
      alert('L?tfen personel se?in.');
      return;
    }
    if (isWarehouseRemovalAction && !canSubmitWarehouseAction) {
      alert('Lokasyon stok bilgisi y?klenmeden i?lem yap?lamaz.');
      return;
    }
    if (
      isWarehouseRemovalAction &&
      selectedItem &&
      typeof selectedItemLocationStock === 'number' &&
      parsedQuantity > selectedItemLocationStock
    ) {
      alert(
        `Se?ilen lokasyonda yeterli stok yok. Maksimum ${selectedItemLocationStock} adet ??k?? yap?labilir.`,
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
          'Kalibrasyon ile ilgili bir uyarý bulunuyor.',
      });
    } else {
      setCalibrationAlert(null);
    }
    resetForm();
  };
  const actionLabels: Record<InventoryActionType, string> = {
    OUT: 'Zimmetle',
    IN: 'Ýade Al',
    SCRAP: 'Hurda Kaydet',
    LOST: 'Kayýp Kaydet',
  };
  const noteLabel =
    action === 'SCRAP'
      ? 'Hurda Açýklamasý'
      : action === 'LOST'
        ? 'Kayýp Açýklamasý'
        : 'Not / Açýklama';
  return (
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_1fr]">
      <div className='mb-8'>
        <h2 className="text-slate-900 text-2xl font-bold">Hýzlý Envanter Ýþlemleri</h2>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 h-full !mb-6 min-h-0">
        <Card className="mb-8 h-full flex flex-col overflow-hidden">
          <CardContent className="h-full p-6">
            <form onSubmit={handleSubmit} className="flex flex-col h-full min-h-0 gap-4">

              {/* TOP SECTION - Fixed */}
              <div className="flex-none space-y-4">
                {calibrationAlert && (
                  <div className="rounded-lg border border-amber-400 bg-amber-50 p-4 text-sm text-amber-900">
                    <div className="flex flex-wrap items-center gap-2 font-semibold">
                      <AlertTriangle className="size-4" />
                      Kalibrasyon Uyarýsý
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
                    Ýade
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
                    Kayýp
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
                  </div>
                )}
              </div>

              {/* MIDDLE SECTION - Scrollable List */}
              {requiresPersonnel && (
                <div className="flex-1 min-h-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 flex flex-col">
                  <div className="flex-1 overflow-y-auto p-3 space-y-2">
                    {action === 'IN' ? (
                      <>
                        {assignmentsLoading && (
                          <p className="text-sm text-slate-600">Zimmetler yükleniyor...</p>
                        )}
                        {!assignmentsLoading && assignments.length === 0 && (
                          <p className="text-sm text-slate-600">Aktif zimmet bulunamadý.</p>
                        )}
                        {!assignmentsLoading &&
                          assignments.length > 0 &&
                          assignments.map((assignment) => {
                            const selection = returnSelections[assignment.assignmentId];
                            const isSelected = Boolean(selection);
                            const itemForAssignment = items.find(
                              (eq) => eq.equipmentItemID === assignment.itemId,
                            );
                            const { label: assignmentLocationLabel } = getItemLocationInfo(itemForAssignment);
                            return (
                              <div
                                key={assignment.assignmentId}
                                className={`rounded-md border px-3 py-2 ${
                                  isSelected ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 bg-white'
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
                                    Ýade et
                                  </label>
                                </div>
                                {isSelected && (
                                  <div
                                    className="mt-3 grid gap-3 sm:grid-cols-2"
                                    onClick={(event) => event.stopPropagation()}
                                  >
                                    <div className="space-y-2">
                                      <Label htmlFor={`return-quantity-${assignment.assignmentId}`}>Miktar</Label>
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
                                      <Label>Lokasyon</Label>
                                      <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                                        {assignmentLocationLabel || 'Lokasyon bilgisi bulunamadi.'}
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        {locationsError && (
                          <p className="mt-2 text-xs text-destructive">{locationsError}</p>
                        )}
                      </>
                    ) : selectedPreviewItems.length === 0 ? (
                      <p className="text-sm text-slate-600">Saðdaki kartlardan malzeme seçin.</p>
                    ) : (
                      selectedPreviewItems.map((item) => (
                        <div key={item.equipmentItemID} className="rounded-md border px-3 py-2 border-slate-200 bg-white">
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                                <span>{item.kalemTanim}</span>
                                <span className="text-destructive">
                                  &nbsp; • {(item.stok ?? 0).toLocaleString('tr-TR')} adet
                                </span>
                              </div>
                              <p className="text-xs text-slate-500">
                                {item.kalemNo || 'Kod yok'} • {item.lokasyon || 'Ana Depo'}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* BOTTOM SECTION - Fixed */}
              <div className="flex-none mt-auto space-y-4 pt-2">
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
                        Seçilen personelin zimmetli malzemesi bulunamadý.
                      </p>
                    )}
                  </div>
                )}
                {requiresWarehouseLocation && action !== 'IN' && (
                  // Lokasyon seçimi kaldýrýldý, sadece bilgi amaçlý gizli input veya state kullanýlýyor
                  null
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
                      <span className="text-slate-600">Depo Stoðu</span>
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
                <Button type="submit" className="w-full" disabled={isSubmitDisabled}>
                  {actionLabels[action]}
                </Button>
              </div>

            </form>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 h-full flex flex-col overflow-hidden">
          <CardHeader className="flex-none">
            <CardTitle>
              {action === 'IN' && selectedPersonnel ? (
                <>
                  Takýmhane Görselleri •{' '}
                  <span className="text-destructive">{selectedPersonnel.fullName}</span>{' '}
                  Zimmetleri
                </>
              ) : (
                'Takýmhane Görselleri'
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 flex-1 min-h-0 overflow-y-auto">
            {action === 'IN' ? (
              selectedPersonnel ? (
                assignmentVisuals.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    Seçilen personel için zimmetli görsel bulunamadý.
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
                          className={`flex flex-col overflow-hidden rounded-lg border shadow-sm ${visualSelected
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
                                SKU tanýmlý deðil
                              </div>
                            )}
                          </div>
                          <div className="space-y-1 px-3 py-2">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                {sku || 'SKU yok'}
                              </p>
                              <input
                                type="checkbox"
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                                checked={visualSelected}
                                onChange={() => handleVisualCardClick(assignment)}
                                onClick={(event) => event.stopPropagation()}
                              />
                            </div>
                            <p className="text-sm font-medium text-slate-900">{assignment.itemName}</p>
                            <p className="text-xs text-slate-500">{assignment.quantityRemaining} adet zimmetli</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                <p className="text-sm text-slate-600">Ýade iþlemi için personel seçin.</p>
              )
            ) : (
              <>
                <div className="mb-4">
                  <Input
                    placeholder="Ürün adý veya kodu ile ara..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="max-w-sm"
                  />
                </div>
                <div className="grid gap-4 grid-cols-1">
                  {filteredItems.length === 0 ? (
                    <p className="text-sm text-slate-600">
                      Arama kriterlerine uygun malzeme bulunamadý.
                    </p>
                  ) : (
                    filteredItems.map((item) => {
                      const sku = item.kalemNo?.trim() ?? '';
                      const isSelected = selectedCardIds.has(item.equipmentItemID);
                      const totalAssignedQuantity = item.assignedQuantity ?? 0;
                      const personnelAssignedQuantity =
                        personnelAssignmentsByItem[item.equipmentItemID] ?? 0;
                      return (
                        <div
                          key={item.equipmentItemID}
                          onClick={() => handleInventorySelection(item)}
                          className={`flex flex-row overflow-hidden rounded-lg border shadow-sm h-28 cursor-pointer transition-all ${isSelected
                              ? 'border-sky-500 bg-slate-50 ring-2 ring-sky-200'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                        >
                          <div className="w-28 h-full flex-none bg-slate-100">
                            {sku ? (
                              <SharedNetworkImage
                                sku={sku}
                                alt={item.kalemTanim ? `${item.kalemTanim} g+Ârseli` : `${sku} g+Ârseli`}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-xs font-semibold uppercase tracking-wide text-slate-500 p-2 text-center">
                                SKU yok
                              </div>
                            )}
                          </div>
                          <div className="flex-1 flex flex-row p-3 min-w-0">
                            <div className="flex-1 flex flex-col gap-1 min-w-0 pr-2">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-sm font-medium text-slate-900 line-clamp-2" title={item.kalemTanim}>
                                  {item.kalemTanim}
                                </p>
                                <input
                                  type="checkbox"
                                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                                  checked={isSelected}
                                  onChange={() => handleInventorySelection(item)}
                                  onClick={(event) => event.stopPropagation()}
                                />
                              </div>
                              <p className="text-xs font-semibold text-slate-500">
                                {sku || 'SKU yok'}
                              </p>
                              <p className="text-xs text-slate-400">
                                Konum: {item.lokasyon || 'Ana Depo'}
                              </p>
                            </div>
                            <div className="flex-none pt-0.5 text-right space-y-1">
                              <p className="text-xs font-medium text-slate-600 whitespace-nowrap">
                                {(item.stok ?? 0).toLocaleString('tr-TR')} Adet
                              </p>
                              <p className="text-[11px] text-slate-500 whitespace-nowrap">
                                Toplam zimmet: {totalAssignedQuantity.toLocaleString('tr-TR')} adet
                              </p>
                              <p className="text-[11px] text-red-600 font-semibold whitespace-nowrap">
                                {selectedPersonnel
                                  ? `Secili personele zimmet: ${personnelAssignedQuantity.toLocaleString('tr-TR')} adet`
                                  : 'Personel secin'}
                              </p>
                            </div>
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

      </div >
    </div >
  );
}



