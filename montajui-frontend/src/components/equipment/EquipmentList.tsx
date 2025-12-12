import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import axios from 'axios';
import apiClient from '../../apiConfig';
import './EquipmentList.css';
// EquipmentList.tsx başına ekle
import { EquipmentListDashboard } from './EquipmentListDashboard';
import EquipmentListAllProduct from './EquipmentListAllProduct';
import EquipmentListStockMovement from './EquipmentListStockMovement';
import EquipmentListInventoryNav from './EquipmentListInventoryNav';
import EquipmentListProductDialog from './EquipmentListProductDialog';
import InventoryFeedbackDialog from './InventoryFeedbackDialog';
import InventoryConfirmDialog from "./InventoryConfirmDialog";
import EquipmentListLocations from './EquipmentListLocations';
import EquipmentListAssignments from './EquipmentListAssignments';
import EquipmentScrapLossReport from './EquipmentScrapLossReport';
import EquipmentMovementReport from './EquipmentMovementReport';
import EquipmentInventoryCounts from './EquipmentInventoryCounts';
import { EquipmentCalibrationPage } from './EquipmentCalibrationPage';
import { EquipmentSuppliersPage } from './EquipmentSuppliersPage';

type EquipmentStatus = 'aktif' | 'bakimda' | 'taslak';
export type EquipmentItem = {
  equipmentItemID: number;
  kalemNo: string;
  kalemTanim: string;
  olcuAciklama: string;
  ureticiKodu?: string | null;
  ureticiKodu2?: string | null;
  tedarikci?: string | null;
  anaGrup?: string | null;
  araGrup?: string | null;
  altGrup?: string | null;
  supplierId?: number | null;
  durum?: string | null;
  lokasyon?: string | null;
  stok: number;
  assignedQuantity?: number;
  sonKullanimTarihi?: string | null;
  sayimTarihi?: string | null;
  fiyat?: number | null;
  minStock?: number | null;
  isCalibrationRequired?: boolean;
  lastCalibrationDate?: string | null;
  calibrationIntervalDays?: number | null;
  calibrationStatus?: string | null;
};

type View =
  | 'dashboard'
  | 'products'
  | 'low-stock'
  | 'locations'
  | 'stock-movement'
  | 'transactions'
  | 'assignments'
  | 'scrap-loss-report'
  | 'movement-report'
  | 'count-sessions'
  | 'calibration'
  | 'suppliers';

export type InventoryOperationResult = {
  calibrationWarning?: boolean;
  calibrationWarningMessage?: string | null;
  calibrationStatus?: string | null;
};

type InventoryActionType = 'OUT' | 'IN' | 'SCRAP' | 'LOST' | 'CALIBRATION_OUT' | 'CALIBRATION_IN';

export type InventoryActionPayload =
  | {
    action: 'OUT' | 'IN';
    itemId: number;
    personnelId: number;
    quantity: number;
    note?: string;
    performedBy?: string;
    locationId?: number;
  }
  | {
    action: 'SCRAP' | 'LOST';
    itemId: number;
    quantity: number;
    personnelId?: number;
    note?: string;
    performedBy?: string;
    locationId?: number;
  }
  | {
    action: 'CALIBRATION_OUT' | 'CALIBRATION_IN';
    itemId: number;
    quantity: number;
    note?: string;
    performedBy?: string;
    locationId?: number;
  };

const normalizeStatus = (value?: string | null): EquipmentStatus => {
  const normalized = (value ?? 'aktif').toLowerCase();
  if (normalized === 'bakimda' || normalized === 'taslak') {
    return normalized;
  }
  return 'aktif';
};

const LOW_STOCK_THRESHOLD = 25;

const EquipmentList: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<EquipmentItem[]>([]);
  const [isFetching, setIsFetching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isProductDialogOpen, setProductDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EquipmentItem | null>(null);
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const loadItems = async () => {
    try {
      setIsFetching(true);
      setError(null);
      const response = await apiClient.get<EquipmentItem[]>('/api/equipmentitems');
      setItems(response.data);
    } catch (err) {
      console.error('Equipment items could not be loaded', err);
      setError('Envanter listesi yuklenemedi.');
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => {
    void loadItems();
  }, []);

  useEffect(() => {
    if (statusMessage || error) {
      setFeedbackOpen(true);
    }
  }, [statusMessage, error]);

  const handleImportButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleCsvFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const formData = new FormData();
    formData.append('file', file);
    try {
      setIsImporting(true);
      setStatusMessage(null);
      setError(null);
      await apiClient.post('/api/equipmentitems/import-csv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setStatusMessage('CSV ice aktarma islemi tamamlandi.');
      await loadItems();
    } catch (err) {
      console.error('Equipment CSV import failed', err);
      setError('CSV dosyasi yuklenemedi.');
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const openDialogForCreate = () => {
    setEditingItem(null);
    setProductDialogOpen(true);
  };

  const handleSaveFromDialog = async (data: any, editingIdFromDialog: number | null) => {
    // dialog bize string'ler gönderiyor; payload'ı senin eski handleSubmit'tekiyle aynı kur.
    const payload = {
      kalemNo: data.kalemNo.trim(),
      kalemTanim: data.kalemTanim.trim(),
      olcuAciklama: data.olcuAciklama.trim(),
      ureticiKodu: data.ureticiKodu?.trim() || null,
      ureticiKodu2: data.ureticiKodu2?.trim() || null,
      tedarikci: data.tedarikci?.trim() || null,
      supplierId: (() => {
        const parsed = Number(data.supplierId);
        return Number.isFinite(parsed) ? parsed : null;
      })(),
      anaGrup: data.anaGrup?.trim() || null,
      araGrup: data.araGrup?.trim() || null,
      altGrup: data.altGrup?.trim() || null,
      stok: Number(data.stok) || 0,
      durum: data.durum,
      lokasyon: data.lokasyon?.trim() || null,
      minStock: data.minStock ? Number(data.minStock) : null,
      sonKullanimTarihi: data.sonKullanimTarihi ? new Date(data.sonKullanimTarihi).toISOString() : null,
      sayimTarihi: data.sayimTarihi ? new Date(data.sayimTarihi).toISOString() : null,
      fiyat: data.fiyat ? Number(data.fiyat) : null,
      isCalibrationRequired: Boolean(data.isCalibrationRequired),
      lastCalibrationDate: data.lastCalibrationDate
        ? new Date(data.lastCalibrationDate).toISOString()
        : null,
      calibrationIntervalDays: data.calibrationIntervalDays
        ? Math.max(0, Number(data.calibrationIntervalDays))
        : null,
    };

    try {
      setIsSaving(true);
      setStatusMessage(null);
      if (editingIdFromDialog) {
        await apiClient.put(`/api/equipmentitems/${editingIdFromDialog}`, payload);
        setStatusMessage('Malzeme kaydı güncellendi.');
      } else {
        await apiClient.post('/api/equipmentitems', payload);
        setStatusMessage('Yeni malzeme eklendi.');
      }
      setProductDialogOpen(false);
      setEditingItem(null);
      await loadItems();
    } catch (err) {
      console.error('Equipment item save failed', err);
      setError('Malzeme kaydedilemedi.');
    } finally {
      setIsSaving(false);
    }
  };


  const handleEdit = (item: EquipmentItem) => {
    setEditingItem(item);
    setProductDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    setPendingDeleteId(id);
    setConfirmOpen(true);
  };

  const handleInventoryAction = async (
    payload: InventoryActionPayload,
  ): Promise<InventoryOperationResult | null> => {
    const product = items.find((i) => i.equipmentItemID === payload.itemId);
    if (!product) {
      setError('Malzeme bulunamadı.');
      return null;
    }
    return saveInventoryAction(payload);
  };

  const handleNavChange = (view: View) => {
    setCurrentView(view);
  };

  const renderDashboard = () => (
    <EquipmentListDashboard
      items={items}
      onViewChange={(view) => handleNavChange(view)}
    />
  );





  const renderProductListing = (lowStockOnly: boolean) => (
    <EquipmentListAllProduct
      items={items}
      lowStockOnly={lowStockOnly}
      lowStockThreshold={LOW_STOCK_THRESHOLD}
      onAddNew={openDialogForCreate}
      onEdit={handleEdit}
      onDelete={handleDelete}
      onImportCsv={handleImportButtonClick}
      isImporting={isImporting}
    />
  );

  // ... tüm useState'ler, helpers ve handler'lar TANIMLANDIKTAN SONRA:


  const saveInventoryAction = useCallback(async (payload: InventoryActionPayload): Promise<InventoryOperationResult | null> => {
    setIsSaving(true);
    setStatusMessage(null);
    setError(null);

    try {
      let successMessage = 'İşlem kaydedildi.';
      let result: InventoryOperationResult | null = null;

      switch (payload.action) {
        case 'OUT': {
          const response = await apiClient.post<InventoryOperationResult>('/api/inventory/out', {
            itemId: payload.itemId,
            personnelId: payload.personnelId,
            quantity: payload.quantity,
            note: payload.note,
            performedBy: payload.performedBy,
            locationId: payload.locationId,
          });
          result = response.data;
          successMessage = 'Zimmet işlemi kaydedildi.';
          break;
        }
        case 'IN': {
          const response = await apiClient.post<InventoryOperationResult>('/api/inventory/in', {
            itemId: payload.itemId,
            personnelId: payload.personnelId,
            quantity: payload.quantity,
            note: payload.note,
            performedBy: payload.performedBy,
            locationId: payload.locationId,
          });
          result = response.data;
          successMessage = 'İade işlemi kaydedildi.';
          break;
        }
        case 'SCRAP':
        case 'LOST': {
          const response = await apiClient.post<InventoryOperationResult>(
            `/api/inventory/${payload.action === 'SCRAP' ? 'scrap' : 'lost'}`,
            {
              itemId: payload.itemId,
              personnelId: payload.personnelId,
              quantity: payload.quantity,
              reason: payload.note,
              performedBy: payload.performedBy,
              locationId: payload.locationId,
            },
          );
          result = response.data;
          successMessage =
            payload.action === 'SCRAP' ? 'Hurda işlemi kaydedildi.' : 'Kayıp işlemi kaydedildi.';
          break;
        }
        case 'CALIBRATION_OUT':
        case 'CALIBRATION_IN': {
          throw new Error('Kalibrasyon işlemleri henüz desteklenmiyor.');
        }
        default:
          throw new Error('Desteklenmeyen envanter hareketi.');
      }

      if (result) {
        setStatusMessage(successMessage);
        await loadItems();
      }

      return result;
    } catch (error) {
      console.error('Inventory movement save failed', error);
      let message = 'İşlem kaydedilemedi.';
      if (axios.isAxiosError(error)) {
        const data = error.response?.data;
        if (typeof data === 'string') {
          message = data;
        } else if (data?.message) {
          message = data.message;
        } else if (data?.title) {
          message = data.title;
        } else if (error.message) {
          message = error.message;
        }
      } else if (error instanceof Error && error.message) {
        message = error.message;
      }
      setError(message);
      return null;
    } finally {
      setIsSaving(false);
    }
  }, [
    apiClient,
    loadItems,
    setError,
    setIsSaving,
    setStatusMessage,
  ]);

  const renderStockMovement = () => (
    <EquipmentListStockMovement
      items={items}
      onInventoryAction={handleInventoryAction}
    />
  );

  const renderLocations = () => (
    <EquipmentListLocations items={items} />
  );

  const renderAssignments = () => (
    <EquipmentListAssignments items={items} />
  );

  const renderScrapLossReport = () => (
    <EquipmentScrapLossReport items={items} />
  );

  const renderMovementReport = () => (
    <EquipmentMovementReport items={items} />
  );

  const renderCountSessions = () => (
    <EquipmentInventoryCounts onInventoryChanged={loadItems} />
  );

  const renderCalibrationPage = () => (
    <EquipmentCalibrationPage items={items} onUpdateItem={loadItems} />
  );

  const renderSuppliers = () => (
    <EquipmentSuppliersPage />
  );

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return renderDashboard();
      case 'products':
        return renderProductListing(false);
      case 'locations':
        return renderLocations();
      case 'stock-movement':
        return renderStockMovement();
      case 'assignments':
        return renderAssignments();
      case 'scrap-loss-report':
        return renderScrapLossReport();
      case 'movement-report':
        return renderMovementReport();
      case 'count-sessions':
        return renderCountSessions();
      case 'calibration':
        return renderCalibrationPage();
      case 'suppliers':
        return renderSuppliers();
      default:
        return renderDashboard();
    }
  };

  return (
    <div className="grid h-screen overflow-hidden grid-cols-[16rem_1fr] gap-6 bg-inventory-bg">
      <EquipmentListInventoryNav
        currentView={currentView}
        onViewChange={(view) => handleNavChange(view)}
      />
      <div className="inventory-workspace">
        <InventoryFeedbackDialog
          open={feedbackOpen}
          onOpenChange={setFeedbackOpen}
          message={statusMessage || error || ""}
          variant={statusMessage ? "success" : "error"}
          onClose={() => {
            // dialog kapat��l��nca mesajlar�� temizle
            if (statusMessage) setStatusMessage("");
            if (error) setError("");
          }}
        />
        {isFetching && items.length === 0 ? (
          <div className="inventory-loading">Veriler yukleniyor...</div>
        ) : (
          <div className="flex-1 min-h-0 h-full flex flex-col">
            {renderView()}
          </div>
        )}
      </div>

      <EquipmentListProductDialog
        isOpen={isProductDialogOpen}
        onClose={() => {
          setProductDialogOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveFromDialog}
        item={editingItem}
        existingItems={items}
      />
      <InventoryConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Malzemeyi silmek istedi�Yinize emin misiniz?"
        message="Bu malzeme kayd�� silinecek. Bu i�Ylem geri al��namaz."
        confirmLabel="Evet, sil"
        cancelLabel="Vazge��"
        onConfirm={async () => {
          if (!pendingDeleteId) return;
          try {
            await apiClient.delete(`/api/equipmentitems/${pendingDeleteId}`);
            setStatusMessage('Malzeme kayd�� silindi.');
            await loadItems();
          } catch (err) {
            console.error('Equipment item delete failed', err);
            setError('Malzeme silinemedi.');
          } finally {
            setPendingDeleteId(null);
          }
        }}
      />
      <input
        type="file"
        accept=".csv,text/csv"
        ref={fileInputRef}
        className="inventory-file-input"
        onChange={handleCsvFileChange}
      />
    </div>
  );
};

export default EquipmentList;
