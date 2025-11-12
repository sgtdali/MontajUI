import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import apiClient from '../../apiConfig';
import './EquipmentList.css';
// EquipmentList.tsx başına ekle
import { EquipmentListDashboard } from './EquipmentListDashboard';
import EquipmentListAllProduct from './EquipmentListAllProduct';
import EquipmentListStockMovement from './EquipmentListStockMovement';
import EquipmentListTransactionHistory from './EquipmentListTransactionHistory';
import EquipmentListInventoryNav from './EquipmentListInventoryNav';
import EquipmentListProductDialog from './EquipmentListProductDialog';
import InventoryFeedbackDialog from './InventoryFeedbackDialog';
import InventoryConfirmDialog from "./InventoryConfirmDialog";

type EquipmentStatus = 'aktif' | 'bakimda' | 'taslak';
export type EquipmentItem = {
  equipmentItemID: number;
  siraNo: number;
  kalemNo: string;
  kalemTanim: string;
  olcuAciklama: string;
  ureticiKodu?: string | null;
  ureticiKodu2?: string | null;
  tedarikci?: string | null;
  anaGrup?: string | null;
  araGrup?: string | null;
  altGrup?: string | null;
  durum?: string | null;
  lokasyon?: string | null;
  stok: number;
  sonKullanimTarihi?: string | null;
  sayimTarihi?: string | null;
  fiyat?: number | null;
  gorselUrl?: string | null;
};

type View = 'dashboard' | 'products' | 'low-stock' | 'stock-movement' | 'transactions';

type TransactionRecord = {
  id: string;
  productId: number;
  productName: string;
  sku: string;
  type: 'entry' | 'exit' | 'scrap';
  quantity: number;
  reason: string;
  date: string;
  time: string;
};

type MovementKind = 'entry' | 'exit' | 'scrap';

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
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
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
    // dialog bize string’ler gönderiyor; payload’ı senin eski handleSubmit’tekiyle aynı kur.
    const payload = {
      siraNo: Number(data.siraNo) || 0,
      kalemNo: data.kalemNo.trim(),
      kalemTanim: data.kalemTanim.trim(),
      olcuAciklama: data.olcuAciklama.trim(),
      ureticiKodu: data.ureticiKodu?.trim() || null,
      ureticiKodu2: data.ureticiKodu2?.trim() || null,
      tedarikci: data.tedarikci?.trim() || null,
      anaGrup: data.anaGrup?.trim() || null,
      araGrup: data.araGrup?.trim() || null,
      altGrup: data.altGrup?.trim() || null,
      stok: Number(data.stok) || 0,
      durum: data.durum,
      lokasyon: data.lokasyon?.trim() || null,
      sonKullanimTarihi: data.sonKullanimTarihi ? new Date(data.sonKullanimTarihi).toISOString() : null,
      sayimTarihi: data.sayimTarihi ? new Date(data.sayimTarihi).toISOString() : null,
      fiyat: data.fiyat ? Number(data.fiyat) : null,
      gorselUrl: data.gorselUrl?.trim() || null,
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

  const addTransactionRecord = (
    product: EquipmentItem,
    quantity: number,
    type: 'entry' | 'exit' | 'scrap',
    reason: string,
  ) => {
    const now = new Date();
    const record: TransactionRecord = {
      id: now.getTime().toString(),
      productId: product.equipmentItemID,
      productName: product.kalemTanim,
      sku: product.kalemNo,
      type,
      quantity,
      reason,
  
      date: now.toLocaleDateString('tr-TR'),
      time: now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
    };
    setTransactions((prev) => [record, ...prev].slice(0, 50));
  };

  const handleStockMovement = async ({
    productId,
    type,
    quantity,
    reason,
    user,
  }: {
    productId: number;
    type: MovementKind;
    quantity: number;
    reason: string;
    user?: string;
  }) => {
    const product = items.find((i) => i.equipmentItemID === productId);
    if (!product) {
      setError('Malzeme bulunamadı.');
      return;
    }
    await saveStockMovement({ product, type, quantity, reason, user });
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


const saveStockMovement = useCallback(async ({
  product,
  type,
  quantity,
  reason,
  user,
}: {
  product: EquipmentItem;
  type: MovementKind;
  quantity: number;
  reason: string;
  user?: string;
}) => {
  const currentStock = Number(product.stok ?? 0);
  const nextStock = type === 'entry'
    ? currentStock + quantity
    : Math.max(0, currentStock - quantity);

  const payload = {
    siraNo: product.siraNo ?? 0,
    kalemNo: product.kalemNo ?? '',
    kalemTanim: product.kalemTanim ?? '',
    olcuAciklama: product.olcuAciklama ?? '',
    ureticiKodu: product.ureticiKodu ?? null,
    ureticiKodu2: product.ureticiKodu2 ?? null,
    tedarikci: product.tedarikci ?? null,
    anaGrup: product.anaGrup ?? null,
    araGrup: product.araGrup ?? null,
    altGrup: product.altGrup ?? null,
    stok: nextStock,
    durum: normalizeStatus(product.durum),
    lokasyon: product.lokasyon ?? null,
    sonKullanimTarihi: product.sonKullanimTarihi ?? null,
    sayimTarihi: product.sayimTarihi ?? null,
    fiyat: product.fiyat ?? null,
    gorselUrl: product.gorselUrl ?? null,
  };

  try {
    setIsSaving(true);
    setStatusMessage(null);
    setError(null);

    await apiClient.put(`/api/equipmentitems/${product.equipmentItemID}`, payload);

    // imzan nasıl ise öyle çağır:
    addTransactionRecord(product, quantity, type, reason);

    setStatusMessage('Stok hareketi kaydedildi.');
    await loadItems();
  } catch (err) {
    console.error('Equipment movement save failed', err);
    setError('Stok hareketi kaydedilemedi.');
  } finally {
    setIsSaving(false);
  }
}, [
  apiClient,
  addTransactionRecord,
  loadItems,
  normalizeStatus,
  setError,
  setIsSaving,
  setStatusMessage,
]);

  const renderStockMovement = () => (
    <EquipmentListStockMovement
      items={items}
      onStockMovement={handleStockMovement}
    />
  );

  const renderTransactions = () => (
    <EquipmentListTransactionHistory transactions={transactions} />
  );

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return renderDashboard();
      case 'products':
        return renderProductListing(false);
      case 'low-stock':
        return renderProductListing(true);
      case 'stock-movement':
        return renderStockMovement();
      case 'transactions':
        return renderTransactions();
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

