import { useEffect, useMemo, useState } from 'react';
import { addDays, differenceInDays, parseISO } from 'date-fns';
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
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Trash2,
  AlertTriangle,
  Ruler,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { useAuth } from '../../context/AuthContext';
import { usePersonnelList } from '../../hooks/usePersonnelData';
import apiClient, { API_BASE_URL } from '../../apiConfig';
import InventoryFeedbackDialog from './InventoryFeedbackDialog';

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
  const [selectedQuantities, setSelectedQuantities] = useState<Record<number, string>>({});
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackVariant, setFeedbackVariant] = useState<'success' | 'error'>('success');
  const [feedbackTitle, setFeedbackTitle] = useState<string | undefined>(undefined);
  const selectionLabel =
    action === 'SCRAP'
      ? 'Hurdaya ekle'
      : action === 'LOST'
        ? 'Kayıp olarak ekle'
        : action === 'OUT'
          ? 'Zimmetle'
          : 'Seç';
  const showPersonnelAssignmentInfo = !(
    (action === 'SCRAP' || action === 'LOST') && adjustmentMode === 'warehouse'
  );

  const showFeedback = (message: string, variant: 'success' | 'error' = 'error', title?: string) => {
    setFeedbackMessage(message);
    setFeedbackVariant(variant);
    setFeedbackTitle(title);
    setFeedbackOpen(true);
  };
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
      label: formatLocationLabel(fallbackLocation) || item?.lokasyon || 'Lokasyon tanımlı değil',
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
    setSelectedQuantities({});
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
    let result = items;

    // Filter by Calibration requirement if "Kalibrasyon" is selected in "Zimmet" (OUT) mode
    if (action === 'OUT' && selectedPersonnelId === 'CALIBRATION') {
      result = result.filter((item) => item.isCalibrationRequired);
    }

    // For person-based scrap/lost, show only items assigned to the selected person
    if (
      (action === 'SCRAP' || action === 'LOST') &&
      adjustmentMode === 'person' &&
      selectedPersonnelId &&
      selectedPersonnelId !== 'CALIBRATION'
    ) {
      const assignedIds = new Set(assignments.map((a) => a.itemId));
      result = result.filter((item) => assignedIds.has(item.equipmentItemID));
    }

    if (!searchQuery.trim()) {
      return result;
    }
    const query = searchQuery.toLowerCase();
    return result.filter(
      (item) =>
        (item.kalemTanim?.toLowerCase() ?? '').includes(query) ||
        (item.kalemNo?.toLowerCase() ?? '').includes(query),
    );
  }, [items, searchQuery, action, selectedPersonnelId, adjustmentMode, assignments]);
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
        setSelectedQuantities((prevQ) => {
          const nextQ = { ...prevQ };
          delete nextQ[item.equipmentItemID];
          return nextQ;
        });
        setSelectedItemId((current) => (current === stringId ? '' : current));
      } else {
        next.add(item.equipmentItemID);
        setSelectedPreviewItems((prevItems) => {
          if (prevItems.some((entry) => entry.equipmentItemID === item.equipmentItemID)) {
            return prevItems;
          }
          return [...prevItems, item];
        });
        setSelectedQuantities((prevQ) => ({ ...prevQ, [item.equipmentItemID]: '1' }));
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

  const getCalibrationStatus = (item: EquipmentItem) => {
    if (!item.isCalibrationRequired || !item.lastCalibrationDate || !item.calibrationIntervalDays) {
      return null;
    }
    const lastDate = parseISO(item.lastCalibrationDate);
    const nextDueDate = addDays(lastDate, item.calibrationIntervalDays);
    const today = new Date();
    const daysRemaining = differenceInDays(nextDueDate, today);

    if (daysRemaining < 0) {
      return { text: `Kalibrasyon süresi ${Math.abs(daysRemaining)} gün geçti`, color: 'text-red-600' };
    } else if (daysRemaining <= 30) {
      return { text: `Kalibrasyona ${daysRemaining} gün kaldı`, color: 'text-amber-600' };
    } else {
      return { text: `Kalibrasyona ${daysRemaining} gün kaldı`, color: 'text-emerald-600' };
    }
  };


  useEffect(() => {
    if (!requiresPersonnel || !selectedPersonnelId || selectedPersonnelId === 'CALIBRATION') {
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
    setSelectedPreviewItems([]);
    setSelectedQuantities({});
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

    // Handle Calibration Actions
    if (selectedPersonnelId === 'CALIBRATION') {
      if (selectedPreviewItems.length === 0) {
        showFeedback('Lütfen en az bir malzeme seçin.');
        return;
      }

      // Validate quantities
      for (const item of selectedPreviewItems) {
        const qtyStr = selectedQuantities[item.equipmentItemID];
        const qty = Number(qtyStr);
        if (Number.isNaN(qty) || qty <= 0) {
          showFeedback(`${item.kalemTanim} için geçerli bir miktar girin.`);
          return;
        }
      }

      let warningResult: InventoryOperationResult | null = null;

      for (const item of selectedPreviewItems) {
        const qty = Number(selectedQuantities[item.equipmentItemID]);
        const payload: InventoryActionPayload = {
          action: action === 'OUT' ? 'CALIBRATION_OUT' : 'CALIBRATION_IN',
          itemId: item.equipmentItemID,
          quantity: qty,
          note: note.trim() || undefined,
          performedBy: authUser?.username,
          locationId: undefined, // Calibration usually doesn't involve warehouse location logic here
        };

        const result = await onInventoryAction(payload);
        if (!result) return;
        if (result.calibrationWarning) {
          warningResult = result;
        }
      }

      if (warningResult) {
        setCalibrationAlert({
          statusLabel: resolveCalibrationLabel(warningResult.calibrationStatus),
          message: warningResult.calibrationWarningMessage ?? 'Kalibrasyon uyarısı.',
        });
      } else {
        setCalibrationAlert(null);
      }
      resetForm();
      return;
    }

    if (action === 'IN') {
      if (requiresPersonnel && !selectedPersonnelId) {
        showFeedback('Lütfen personel seçin.');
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
        showFeedback('İade edilecek malzeme seçin.');
        return;
      }
      for (const { assignment, selection, locationInfo } of selections) {
        const quantityValue = Number(selection.quantity);
        if (
          Number.isNaN(quantityValue) ||
          quantityValue <= 0 ||
          quantityValue > assignment.quantityRemaining
        ) {
          showFeedback('Geçerli miktar girin.');
          return;
        }
        const locationIdValue = selection.locationId || locationInfo.locationId;
        if (!locationIdValue) {
          showFeedback('Her malzeme için lokasyon bilgisi bulunamadı.');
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
            'Kalibrasyon ile ilgili bir uyarı bulunuyor.',
        });
      } else {
        setCalibrationAlert(null);
      }
      resetForm();
      return;
    }


    // OUT (Zimmet), SCRAP, LOST actions
    if (requiresPersonnel && !selectedPersonnelId) {
      showFeedback('Lütfen personel seçin.');
      return;
    }

    if (selectedPreviewItems.length === 0) {
      showFeedback('Lütfen en az bir malzeme seçin.');
      return;
    }

    // Validate all items first
    for (const item of selectedPreviewItems) {
      const qtyStr = selectedQuantities[item.equipmentItemID];
      const qty = Number(qtyStr);
      if (Number.isNaN(qty) || qty <= 0) {
        showFeedback(`${item.kalemTanim} için geçerli bir miktar girin.`);
        return;
      }

      if (isWarehouseRemovalAction) {
        // Check stock if needed (simplified check, ideally we need per-item location stock)
        // For now, we'll skip complex per-location stock check for multiple items 
        // or rely on backend validation/error.
        // If we strictly need to check stock:
        const stock = item.stok ?? 0;
        if (qty > stock) {
          showFeedback(`${item.kalemTanim} için yeterli stok yok. Mevcut: ${stock}`);
          return;
        }
      }
    }

    let warningResult: InventoryOperationResult | null = null;

    for (const item of selectedPreviewItems) {
      const qty = Number(selectedQuantities[item.equipmentItemID]);
      const locationIdValue =
        requiresWarehouseLocation && selectedLocationId
          ? Number(selectedLocationId)
          : undefined;

      const payload: InventoryActionPayload =
        action === 'OUT'
          ? {
            action,
            itemId: item.equipmentItemID,
            personnelId: Number(selectedPersonnelId),
            quantity: qty,
            note: note.trim() || undefined,
            performedBy: authUser?.username,
            locationId: locationIdValue,
          }
          : {
            action,
            itemId: item.equipmentItemID,
            quantity: qty,
            personnelId:
              adjustmentMode === 'person' ? Number(selectedPersonnelId) : undefined,
            note: note.trim() || undefined,
            performedBy: authUser?.username,
            locationId: locationIdValue,
          };

      const result = await onInventoryAction(payload);
      if (!result) {
        // If one fails, we stop? Or continue? 
        // Usually better to stop or show error. For now, we return.
        return;
      }
      if (result?.calibrationWarning) {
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
  };
  const actionLabels: Record<InventoryActionType, string> = {
    OUT: 'Zimmetle',
    IN: 'İade Al',
    SCRAP: 'Hurda Kaydet',
    LOST: 'Kayıp Kaydet',
    CALIBRATION_OUT: 'Kalibrasyona Gönder',
    CALIBRATION_IN: 'Kalibrasyondan Al',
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
                        <SelectItem value="CALIBRATION" className="font-semibold text-amber-600">
                          Kalibrasyon
                        </SelectItem>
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
              <div className="flex-1 min-h-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 flex flex-col">
                  <div className="flex-1 overflow-y-auto p-3 space-y-2">
                  {action === 'IN' && selectedPersonnelId !== 'CALIBRATION' ? (
                    <>
                      {assignmentsLoading && (
                        <p className="text-sm text-slate-600">Zimmetler yükleniyor...</p>
                      )}
                      {!assignmentsLoading && assignments.length === 0 && (
                        <p className="text-sm text-slate-600">Aktif zimmet bulunamadı.</p>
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
                              className={`rounded-md border px-3 py-2 ${isSelected ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 bg-white'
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
                                  İade et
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
                                      {assignmentLocationLabel || 'Lokasyon bilgisi bulunamadı.'}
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
                  ) : (action === 'SCRAP' || action === 'LOST') && adjustmentMode === 'person' ? (
                    assignments.length === 0 ? (
                      <p className="text-sm text-slate-600">Seçili personele ait zimmetli malzeme yok.</p>
                    ) : (
                      assignments.map((assignment) => {
                        const item = items.find((eq) => eq.equipmentItemID === assignment.itemId);
                        if (!item) {
                          return null;
                        }
                        const isSelected = selectedCardIds.has(item.equipmentItemID);
                        const qtyValue = selectedQuantities[item.equipmentItemID] || '';
                        return (
                          <div key={assignment.assignmentId} className={`rounded-md border px-3 py-2 ${isSelected ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 bg-white'}`}>
                            <div className="flex items-start justify-between gap-3">
                              <div className="space-y-1 flex-1">
                                <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                                  <span>{item.kalemTanim}</span>
                                  <Badge variant="outline" className="bg-white border-slate-300 text-slate-700 font-normal">
                                    Zimmetli: {assignment.quantityRemaining.toLocaleString('tr-TR')}
                                  </Badge>
                                </div>
                                <p className="text-xs text-slate-500">
                                  {item.kalemNo || 'Kod yok'} • {item.lokasyon || 'Ana Depo'}
                                </p>
                              </div>
                              <label
                                className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer"
                                onClick={(event) => event.stopPropagation()}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleInventorySelection(item)}
                                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                />
                                {selectionLabel}
                              </label>
                            </div>
                            {isSelected && (
                              <div className="mt-2">
                                <Label htmlFor={`qty-${item.equipmentItemID}`} className="text-xs">Miktar</Label>
                                <Input
                                  id={`qty-${item.equipmentItemID}`}
                                  type="number"
                                  min="1"
                                  max={assignment.quantityRemaining}
                                  className="h-8 mt-1 bg-white"
                                  value={qtyValue}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setSelectedQuantities((prev) => ({ ...prev, [item.equipmentItemID]: val }));
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })
                    )
                  ) : selectedPreviewItems.length === 0 ? (
                    <p className="text-sm text-slate-600">Sağdaki kartlardan malzeme seçin.</p>
                  ) : (
                    selectedPreviewItems.map((item) => {
                      const personnelAssignedQuantity =
                        personnelAssignmentsByItem[item.equipmentItemID] ?? 0;
                      return (
                        <div key={item.equipmentItemID} className="rounded-md border px-3 py-2 border-emerald-400 bg-emerald-50">
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1 flex-1">
                              <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span>{item.kalemTanim}</span>
                                  <Badge variant="outline" className="bg-white border-slate-300 text-slate-700 font-normal">
                                    Stok: {(item.stok ?? 0).toLocaleString('tr-TR')}
                                  </Badge>
                                  {selectedPersonnel && (
                                    <Badge variant="outline" className="bg-white border-slate-300 text-slate-700 font-normal">
                                      Zimmetli: {personnelAssignedQuantity.toLocaleString('tr-TR')}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                              <p className="text-xs text-slate-500">
                                {item.kalemNo || 'Kod yok'} • {item.lokasyon || 'Ana Depo'}
                              </p>
                            </div>
                            <label
                              className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer"
                              onClick={(event) => event.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={true}
                                onChange={() => handleInventorySelection(item)}
                                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                              />
                              {selectionLabel}
                            </label>
                          </div>
                          <div className="mt-2">
                            <Label htmlFor={`qty-${item.equipmentItemID}`} className="text-xs">Miktar</Label>
                            <Input
                              id={`qty-${item.equipmentItemID}`}
                              type="number"
                              min="1"
                              className="h-8 mt-1 bg-white"
                              value={selectedQuantities[item.equipmentItemID] || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setSelectedQuantities(prev => ({ ...prev, [item.equipmentItemID]: val }));
                              }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                  </div>
                </div>

              {/* BOTTOM SECTION - Fixed */}
              <div className="flex-none mt-auto space-y-4 pt-2">
                {requiresWarehouseLocation && action !== 'IN' && (
                  // Lokasyon seçimi kaldırıldı, sadece bilgi amaçlı gizli input veya state kullanılıyor
                  null
                )}
                {action !== 'IN' ? (
                  <div className="grid grid-cols-1 gap-4">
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
                {/* Summary section removed */}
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
                  Takımhane Görselleri •{' '}
                  <span className="text-destructive">{selectedPersonnel.fullName}</span>{' '}
                  Zimmetleri
                </>
              ) : (
                'Takımhane Görselleri'
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 flex-1 min-h-0 overflow-y-auto">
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
                                SKU tanımlı değil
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
                <p className="text-sm text-slate-600">İade işlemi için personel seçin.</p>
              )
            ) : (
              <>
                <div className="mb-4">
                  <Input
                    placeholder="Ürün adı veya kodu ile ara..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="max-w-sm"
                  />
                </div>
                <div className="grid gap-4 grid-cols-1">
                  {filteredItems.length === 0 ? (
                    <p className="text-sm text-slate-600">
                      Arama kriterlerine uygun malzeme bulunamadı.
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
                                alt={item.kalemTanim ? `${item.kalemTanim} görseli` : `${sku} görseli`}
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
                                <div className="flex items-center">
                                  <p className="text-sm font-medium text-slate-900 line-clamp-2" title={item.kalemTanim}>
                                    {item.kalemTanim}
                                  </p>
                                  {item.isCalibrationRequired && (
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Ruler className="ml-2 h-4 w-4 text-slate-400 hover:text-slate-600 cursor-pointer" />
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        <p>Kalibrasyon</p>
                                      </TooltipContent>
                                    </Tooltip>
                                  )}
                                </div>
                              </div>
                              <p className="text-xs font-semibold text-slate-500">
                                {sku || 'SKU yok'}
                              </p>
                              <p className="text-xs text-slate-400">
                                Konum: {item.lokasyon || 'Ana Depo'}
                              </p>
                              {(() => {
                                const status = getCalibrationStatus(item);
                                if (status) {
                                  return (
                                    <div className={`text-xs font-medium ${status.color}`}>
                                      {status.text}
                                    </div>
                                  );
                                }
                                return null;
                              })()}
                            </div>
                            <div className="flex-none pt-0.5 text-right space-y-1 flex flex-col items-end">
                              <p className="text-xs font-medium text-slate-600 whitespace-nowrap">
                                {(item.stok ?? 0).toLocaleString('tr-TR')} Adet
                              </p>
                              <p className="text-[11px] text-slate-500 whitespace-nowrap">
                                Toplam zimmet: {totalAssignedQuantity.toLocaleString('tr-TR')} adet
                              </p>
                              {showPersonnelAssignmentInfo && (
                                <p className="text-[11px] text-red-600 font-semibold whitespace-nowrap">
                                  {selectedPersonnel
                                    ? `Seçili personele zimmet: ${personnelAssignedQuantity.toLocaleString('tr-TR')} adet`
                                    : 'Personel seçin'}
                                </p>
                              )}
                              <div onClick={(event) => event.stopPropagation()} className="mt-1">
                                <input
                                  type="checkbox"
                                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                                  checked={isSelected}
                                  onChange={() => handleInventorySelection(item)}
                                />
                              </div>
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
      <InventoryFeedbackDialog
        open={feedbackOpen}
        onOpenChange={setFeedbackOpen}
        message={feedbackMessage}
        variant={feedbackVariant}
        title={feedbackTitle}
      />
    </div >
  );
}
