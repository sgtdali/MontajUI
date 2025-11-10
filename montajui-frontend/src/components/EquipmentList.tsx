
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../apiConfig';
import { useAuth } from '../context/AuthContext';
import './EquipmentList.css';

type EquipmentStatus = 'aktif' | 'bakimda' | 'taslak';
type EquipmentItem = {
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

type EquipmentFormState = {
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
  durum: EquipmentStatus;
  lokasyon: string;
  sonKullanimTarihi: string;
  sayimTarihi: string;
  fiyat: string;
  gorselUrl: string;
};

type View = 'dashboard' | 'products' | 'low-stock' | 'stock-movement' | 'transactions';

type TransactionRecord = {
  id: string;
  productId: number;
  productName: string;
  sku: string;
  type: 'entry' | 'exit';
  quantity: number;
  reason: string;
  userName: string;
  date: string;
  time: string;
};

const defaultFormState: EquipmentFormState = {
  siraNo: '',
  kalemNo: '',
  kalemTanim: '',
  olcuAciklama: '',
  ureticiKodu: '',
  ureticiKodu2: '',
  tedarikci: '',
  anaGrup: '',
  araGrup: '',
  altGrup: '',
  stok: '',
  durum: 'aktif',
  lokasyon: '',
  sonKullanimTarihi: '',
  sayimTarihi: '',
  fiyat: '',
  gorselUrl: '',
};

const formatDate = (value?: string | null) => {
  if (!value) {
    return '-';
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return '-';
  }
  return parsed.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};

const dateInputValue = (value?: string | null) => (value ? value.slice(0, 10) : '');
const formatNumber = (value: number) => new Intl.NumberFormat('tr-TR').format(value);
const formatCurrency = (value?: number | null) => {
  if (value === null || value === undefined) {
    return '-';
  }
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(value);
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
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<EquipmentItem[]>([]);
  const [isFetching, setIsFetching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [formState, setFormState] = useState<EquipmentFormState>(defaultFormState);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [movementForm, setMovementForm] = useState({
    productId: '',
    type: 'entry' as 'entry' | 'exit',
    qty: '',
    reason: '',
    userName: user?.fullName ?? user?.username ?? user?.email ?? 'Sistem',
  });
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
    if (items.length && !movementForm.productId) {
      setMovementForm((prev) => ({
        ...prev,
        productId: String(items[0].equipmentItemID),
      }));
    }
  }, [items, movementForm.productId]);

  useEffect(() => {
    setMovementForm((prev) => ({
      ...prev,
      userName: user?.fullName ?? user?.username ?? user?.email ?? prev.userName,
    }));
  }, [user]);

  const resetForm = () => {
    setFormState(defaultFormState);
    setEditingId(null);
  };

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

  const openDrawerForCreate = () => {
    resetForm();
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    resetForm();
  };

  const handleFormChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target;
    setFormState((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const validateForm = () => {
    if (!formState.kalemNo.trim()) {
      setError('Kalem numarasi gerekli.');
      return false;
    }
    if (!formState.kalemTanim.trim()) {
      setError('Kalem tanimi gerekli.');
      return false;
    }
    if (!formState.olcuAciklama.trim()) {
      setError('Olcu aciklamasi gerekli.');
      return false;
    }
    if (!formState.anaGrup.trim()) {
      setError('Ana grup bilgisi gerekli.');
      return false;
    }
    if (!formState.stok.trim()) {
      setError('Stok miktari gerekli.');
      return false;
    }
    setError(null);
    return true;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validateForm()) {
      return;
    }
    const payload = {
      siraNo: Number(formState.siraNo) || 0,
      kalemNo: formState.kalemNo.trim(),
      kalemTanim: formState.kalemTanim.trim(),
      olcuAciklama: formState.olcuAciklama.trim(),
      ureticiKodu: formState.ureticiKodu.trim() || null,
      ureticiKodu2: formState.ureticiKodu2.trim() || null,
      tedarikci: formState.tedarikci.trim() || null,
      anaGrup: formState.anaGrup.trim() || null,
      araGrup: formState.araGrup.trim() || null,
      altGrup: formState.altGrup.trim() || null,
      stok: Number(formState.stok) || 0,
      durum: formState.durum,
      lokasyon: formState.lokasyon.trim() || null,
      sonKullanimTarihi: formState.sonKullanimTarihi ? new Date(formState.sonKullanimTarihi).toISOString() : null,
      sayimTarihi: formState.sayimTarihi ? new Date(formState.sayimTarihi).toISOString() : null,
      fiyat: formState.fiyat ? Number(formState.fiyat) : null,
      gorselUrl: formState.gorselUrl.trim() || null,
    };
    try {
      setIsSaving(true);
      setStatusMessage(null);
      if (editingId) {
        await apiClient.put(`/api/equipmentitems/${editingId}`, payload);
        setStatusMessage('Malzeme kaydi guncellendi.');
      } else {
        await apiClient.post('/api/equipmentitems', payload);
        setStatusMessage('Yeni malzeme eklendi.');
      }
      closeDrawer();
      await loadItems();
    } catch (err) {
      console.error('Equipment item save failed', err);
      setError('Malzeme kaydedilemedi.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (item: EquipmentItem) => {
    setEditingId(item.equipmentItemID);
    setFormState({
      siraNo: item.siraNo?.toString() ?? '',
      kalemNo: item.kalemNo ?? '',
      kalemTanim: item.kalemTanim ?? '',
      olcuAciklama: item.olcuAciklama ?? '',
      ureticiKodu: item.ureticiKodu ?? '',
      ureticiKodu2: item.ureticiKodu2 ?? '',
      tedarikci: item.tedarikci ?? '',
      anaGrup: item.anaGrup ?? '',
      araGrup: item.araGrup ?? '',
      altGrup: item.altGrup ?? '',
      stok: item.stok?.toString() ?? '',
      durum: normalizeStatus(item.durum),
      lokasyon: item.lokasyon ?? '',
      sonKullanimTarihi: dateInputValue(item.sonKullanimTarihi),
      sayimTarihi: dateInputValue(item.sayimTarihi),
      fiyat: item.fiyat?.toString() ?? '',
      gorselUrl: item.gorselUrl ?? '',
    });
    setDrawerOpen(true);
  };

  const handleDelete = async (id: number) => {
    const confirmation = window.confirm('Bu malzemeyi silmek istediginizden emin misiniz?');
    if (!confirmation) {
      return;
    }
    try {
      setDeletingId(id);
      await apiClient.delete(`/api/equipmentitems/${id}`);
      setStatusMessage('Malzeme kaydi silindi.');
      await loadItems();
    } catch (err) {
      console.error('Equipment item delete failed', err);
      setError('Malzeme silinemedi.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleMovementFieldChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = event.target;
    setMovementForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const selectedMovementProduct = useMemo(
    () => items.find((item) => String(item.equipmentItemID) === movementForm.productId) ?? null,
    [items, movementForm.productId],
  );

  const addTransactionRecord = (
    product: EquipmentItem,
    quantity: number,
    type: 'entry' | 'exit',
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
      userName: movementForm.userName || 'Sistem',
      date: now.toLocaleDateString('tr-TR'),
      time: now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
    };
    setTransactions((prev) => [record, ...prev].slice(0, 50));
  };

  const handleMovementSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedMovementProduct) {
      setError('Lutfen once bir malzeme secin.');
      return;
    }
    const quantity = Number(movementForm.qty);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setError('Gecerli bir miktar girin.');
      return;
    }
    const currentStock = Number(selectedMovementProduct.stok ?? 0);
    let nextStock = currentStock;
    if (movementForm.type === 'entry') {
      nextStock = currentStock + quantity;
    } else {
      nextStock = Math.max(0, currentStock - quantity);
    }
    const payload = {
      siraNo: selectedMovementProduct.siraNo ?? 0,
      kalemNo: selectedMovementProduct.kalemNo ?? '',
      kalemTanim: selectedMovementProduct.kalemTanim ?? '',
      olcuAciklama: selectedMovementProduct.olcuAciklama ?? '',
      ureticiKodu: selectedMovementProduct.ureticiKodu ?? null,
      ureticiKodu2: selectedMovementProduct.ureticiKodu2 ?? null,
      tedarikci: selectedMovementProduct.tedarikci ?? null,
      anaGrup: selectedMovementProduct.anaGrup ?? null,
      araGrup: selectedMovementProduct.araGrup ?? null,
      altGrup: selectedMovementProduct.altGrup ?? null,
      stok: nextStock,
      durum: normalizeStatus(selectedMovementProduct.durum),
      lokasyon: selectedMovementProduct.lokasyon ?? null,
      sonKullanimTarihi: selectedMovementProduct.sonKullanimTarihi ?? null,
      sayimTarihi: selectedMovementProduct.sayimTarihi ?? null,
      fiyat: selectedMovementProduct.fiyat ?? null,
      gorselUrl: selectedMovementProduct.gorselUrl ?? null,
    };
    try {
      setIsSaving(true);
      setStatusMessage(null);
      setError(null);
      await apiClient.put(`/api/equipmentitems/${selectedMovementProduct.equipmentItemID}`, payload);
      addTransactionRecord(selectedMovementProduct, quantity, movementForm.type, movementForm.reason);
      setStatusMessage('Stok hareketi kaydedildi.');
      setMovementForm((prev) => ({
        ...prev,
        qty: '',
        reason: '',
      }));
      await loadItems();
    } catch (err) {
      console.error('Equipment movement save failed', err);
      setError('Stok hareketi kaydedilemedi.');
    } finally {
      setIsSaving(false);
    }
  };
  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    items.forEach((item) => {
      if (item.anaGrup) {
        set.add(item.anaGrup);
      }
    });
    return ['all', ...Array.from(set)];
  }, [items]);

  const filteredProducts = useMemo(() => {
    const normalized = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      const matchesSearch =
        !normalized ||
        item.kalemTanim.toLowerCase().includes(normalized) ||
        item.kalemNo.toLowerCase().includes(normalized);
      const matchesCategory = categoryFilter === 'all' || (item.anaGrup ?? '') === categoryFilter;
      const matchesLowStock =
        currentView !== 'low-stock' || (item.stok ?? 0) <= LOW_STOCK_THRESHOLD;
      return matchesSearch && matchesCategory && matchesLowStock;
    });
  }, [items, searchTerm, categoryFilter, currentView]);

  const lowStockItems = useMemo(
    () => items.filter((item) => (item.stok ?? 0) <= LOW_STOCK_THRESHOLD),
    [items],
  );

  const dashboardMetrics = useMemo(() => {
    const totalProducts = items.length;
    const totalStock = items.reduce((sum, item) => sum + (item.stok ?? 0), 0);
    return {
      totalProducts,
      totalStock,
      lowStock: lowStockItems.length,
    };
  }, [items, lowStockItems]);

  const handleNavChange = (view: View) => {
    setCurrentView(view);
    setSearchTerm('');
    setCategoryFilter('all');
  };

  const renderDashboard = () => (
    <section className="inventory-view">
      <header className="inventory-view-header">
        <h1>Envanter Dashboard</h1>
        <p>Genel stok durumunu ozetler.</p>
      </header>
      <div className="dashboard-grid">
        <div className="dashboard-card">
          <p className="dashboard-card-label">Toplam Malzeme</p>
          <p className="dashboard-card-value">{formatNumber(dashboardMetrics.totalProducts)}</p>
          <span className="dashboard-card-sub">Sistemde kayitli benzersiz kalem</span>
        </div>
        <div className="dashboard-card">
          <p className="dashboard-card-label">Toplam Stok</p>
          <p className="dashboard-card-value">{formatNumber(dashboardMetrics.totalStock)} Adet</p>
          <span className="dashboard-card-sub">Depolardaki toplam miktar</span>
        </div>
        <div className="dashboard-card">
          <p className="dashboard-card-label">Dusuk Stok</p>
          <p className="dashboard-card-value">{formatNumber(dashboardMetrics.lowStock)}</p>
          <span className="dashboard-card-sub">Esik degerin altinda kalanlar</span>
        </div>
      </div>
      <div className="dashboard-panels">
        <div className="dashboard-panel">
          <div className="dashboard-panel-header">
            <h2>Dusuk Stok Listesi</h2>
            <button
              type="button"
              className="inventory-btn-text"
              onClick={() => handleNavChange('low-stock')}
            >
              Listeyi ac
            </button>
          </div>
          {lowStockItems.length === 0 ? (
            <p className="dashboard-empty">Tum malzemeler guvenli seviyede.</p>
          ) : (
            <ul className="dashboard-list">
              {lowStockItems.slice(0, 5).map((item) => (
                <li key={item.equipmentItemID}>
                  <div>
                    <p>{item.kalemTanim}</p>
                    <span>SKU: {item.kalemNo}</span>
                  </div>
                  <strong>{formatNumber(item.stok ?? 0)} Adet</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="dashboard-panel">
          <div className="dashboard-panel-header">
            <h2>Kategori Dagilimi</h2>
          </div>
          {categoryOptions.length <= 1 ? (
            <p className="dashboard-empty">Kategori verisi bulunamadi.</p>
          ) : (
            <div className="dashboard-breakdown">
              {categoryOptions
                .filter((option) => option !== 'all')
                .map((category) => {
                  const count = items.filter((item) => item.anaGrup === category).length;
                  return (
                    <div key={category} className="dashboard-breakdown-row">
                      <div className="dashboard-breakdown-label">
                        <span>{category}</span>
                        <span>{formatNumber(count)} kalem</span>
                      </div>
                      <div className="dashboard-breakdown-bar">
                        <div
                          className="dashboard-breakdown-fill"
                          style={{
                            width: `${(count / (items.length || 1)) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>
    </section>
  );

  const renderProductListing = (lowStockOnly: boolean) => (
    <section className="inventory-view">
      <header className="inventory-view-header">
        <div>
          <h1>{lowStockOnly ? 'Dusuk Stok Listesi' : 'Tum Malzemeler'}</h1>
          <p>
            {lowStockOnly
              ? 'Esik degerin altinda kalan kalemleri goruntuleyin.'
              : 'Envanterdeki tum kalemleri yonetin.'}
          </p>
        </div>
        <div className="inventory-products-actions">
          <button
            type="button"
            className="inventory-btn-outline"
            onClick={handleImportButtonClick}
            disabled={isImporting}
          >
            {isImporting ? 'Ice aktariliyor...' : 'CSV Ice Aktar'}
          </button>
          <button type="button" className="inventory-btn-primary" onClick={openDrawerForCreate}>
            Yeni Malzeme
          </button>
        </div>
      </header>
      <div className="inventory-products-controls">
        <div className="inventory-search-wrapper">
          <input
            type="search"
            placeholder="Malzeme veya SKU ara"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>
        <select
          className="inventory-select"
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          {categoryOptions.map((option) => (
            <option key={option} value={option}>
              {option === 'all' ? 'Tum Kategoriler' : option}
            </option>
          ))}
        </select>
      </div>
      <div className="inventory-table-card">
        <table className="inventory-table">
          <thead>
            <tr>
              <th>Malzeme</th>
              <th>SKU</th>
              <th>Kategori</th>
              <th>Tedarikci</th>
              <th>Stok</th>
              <th>Lokasyon</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={7} className="inventory-table-empty">
                  Kriterlere uygun malzeme bulunamadi.
                </td>
              </tr>
            ) : (
              filteredProducts.map((item) => (
                <tr key={item.equipmentItemID}>
                  <td>
                    <div className="inventory-table-title">{item.kalemTanim}</div>
                    <div className="inventory-table-subtitle">
                      {item.anaGrup ?? 'Kategori yok'}
                    </div>
                  </td>
                  <td>{item.kalemNo}</td>
                  <td>{item.anaGrup ?? '-'}</td>
                  <td>{item.tedarikci ?? '-'}</td>
                  <td>
                    <strong>{formatNumber(item.stok ?? 0)}</strong>
                    <span className="inventory-table-subtitle">Adet</span>
                  </td>
                  <td>{item.lokasyon ?? '-'}</td>
                  <td>
                    <div className="inventory-table-actions">
                      <button
                        type="button"
                        className="inventory-btn-text"
                        onClick={() => handleEdit(item)}
                      >
                        Duzenle
                      </button>
                      <button
                        type="button"
                        className="inventory-btn-text danger"
                        onClick={() => handleDelete(item.equipmentItemID)}
                        disabled={deletingId === item.equipmentItemID}
                      >
                        {deletingId === item.equipmentItemID ? '...' : 'Sil'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
  const renderStockMovement = () => (
    <section className="inventory-view">
      <header className="inventory-view-header">
        <div>
          <h1>Stok Hareketi</h1>
          <p>Giris / cikis kayitlarini olusturun.</p>
        </div>
        <div className="inventory-products-actions">
          <button
            type="button"
            className="inventory-btn-outline"
            onClick={() => setMovementForm((prev) => ({ ...prev, qty: '', reason: '' }))}
          >
            Temizle
          </button>
        </div>
      </header>
      <div className="movement-layout">
        <div className="movement-card">
          <div className="movement-card__header">
            <h2 className="movement-title">Secilen Malzeme</h2>
            <span className="movement-tag">
              {selectedMovementProduct ? normalizeStatus(selectedMovementProduct.durum) : 'Bekleniyor'}
            </span>
          </div>
          <div className="movement-selector">
            <label htmlFor="movement-product">Malzeme Sec</label>
            <select
              id="movement-product"
              name="productId"
              value={movementForm.productId}
              onChange={handleMovementFieldChange}
            >
              {items.map((item) => (
                <option key={item.equipmentItemID} value={item.equipmentItemID}>
                  {item.kalemTanim}
                </option>
              ))}
            </select>
          </div>
          {selectedMovementProduct ? (
            <>
              <div className="movement-material">
                <div className="movement-thumb">
                  {selectedMovementProduct.gorselUrl ? (
                    <img src={selectedMovementProduct.gorselUrl} alt={selectedMovementProduct.kalemTanim} />
                  ) : (
                    <span>{selectedMovementProduct.kalemTanim.slice(0, 1)}</span>
                  )}
                </div>
                <div>
                  <div className="movement-material__name">{selectedMovementProduct.kalemTanim}</div>
                  <div className="movement-material__meta">
                    SKU: {selectedMovementProduct.kalemNo} - Kategori: {selectedMovementProduct.anaGrup ?? '-'}
                  </div>
                  <div className="movement-material__meta">
                    Mevcut Stok:{' '}
                    <span className="material-meta__strong">
                      {formatNumber(selectedMovementProduct.stok ?? 0)} Adet
                    </span>
                  </div>
                </div>
              </div>
              <div className="movement-grid">
                <div>
                  <div className="movement-label">Lokasyon</div>
                  <div className="movement-value">{selectedMovementProduct.lokasyon ?? '-'}</div>
                </div>
                <div>
                  <div className="movement-label">Son Sayim</div>
                  <div className="movement-value">{formatDate(selectedMovementProduct.sayimTarihi)}</div>
                </div>
                <div>
                  <div className="movement-label">Ana Grup</div>
                  <div className="movement-value">{selectedMovementProduct.anaGrup ?? '-'}</div>
                </div>
                <div>
                  <div className="movement-label">Birim Fiyat</div>
                  <div className="movement-value">
                    {selectedMovementProduct.fiyat ? formatCurrency(selectedMovementProduct.fiyat) : '-'}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="movement-empty">Listeden bir malzeme secin.</p>
          )}
        </div>
        <div className="movement-card">
          <div className="movement-card__header">
            <h2 className="movement-title">Hareket Bilgileri</h2>
          </div>
          <form className="movement-form" onSubmit={handleMovementSubmit}>
            <div className="form-row">
              <label className="form-label">Islem Tipi</label>
              <div className="radio-group">
                {['entry', 'exit'].map((type) => (
                  <label key={type} className="radio-chip">
                    <input
                      type="radio"
                      name="type"
                      value={type}
                      checked={movementForm.type === type}
                      onChange={(event) =>
                        setMovementForm((prev) => ({
                          ...prev,
                          type: event.target.value as 'entry' | 'exit',
                        }))
                      }
                    />
                    <span>{type === 'entry' ? 'Giris' : 'Cikis'}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="form-row form-row--two">
              <div>
                <label className="form-label" htmlFor="movement-qty">
                  Miktar
                </label>
                <input
                  id="movement-qty"
                  name="qty"
                  type="number"
                  min="0"
                  className="form-input"
                  placeholder="0"
                  value={movementForm.qty}
                  onChange={handleMovementFieldChange}
                />
              </div>
              <div>
                <label className="form-label" htmlFor="movement-user">
                  Kullanici
                </label>
                <input
                  id="movement-user"
                  name="userName"
                  className="form-input"
                  value={movementForm.userName}
                  onChange={handleMovementFieldChange}
                />
              </div>
            </div>
            <div className="form-row">
              <label className="form-label" htmlFor="movement-reason">
                Aciklama
              </label>
              <textarea
                id="movement-reason"
                name="reason"
                className="form-input form-textarea"
                rows={3}
                placeholder="Islem ile ilgili not girin"
                value={movementForm.reason}
                onChange={handleMovementFieldChange}
              />
            </div>
            <div className="form-actions">
              <div />
              <div className="form-actions__right">
                <button type="submit" className="inventory-btn-primary" disabled={isSaving}>
                  {isSaving ? 'Kaydediliyor...' : 'Hareketi Kaydet'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );

  const renderTransactions = () => (
    <section className="inventory-view">
      <header className="inventory-view-header">
        <div>
          <h1>Islem Gecmisi</h1>
          <p>Son yapilan stok hareketleri.</p>
        </div>
      </header>
      <div className="inventory-table-card">
        <table className="inventory-table">
          <thead>
            <tr>
              <th>Tarih</th>
              <th>Saat</th>
              <th>Malzeme</th>
              <th>SKU</th>
              <th>Islem</th>
              <th>Miktar</th>
              <th>Kullanici</th>
              <th>Aciklama</th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 ? (
              <tr>
                <td colSpan={8} className="inventory-table-empty">
                  Henuz kayit bulunmuyor.
                </td>
              </tr>
            ) : (
              transactions.map((record) => (
                <tr key={record.id}>
                  <td>{record.date}</td>
                  <td>{record.time}</td>
                  <td>{record.productName}</td>
                  <td>{record.sku}</td>
                  <td>{record.type === 'entry' ? 'Giris' : 'Cikis'}</td>
                  <td>{formatNumber(record.quantity)} Adet</td>
                  <td>{record.userName}</td>
                  <td>{record.reason || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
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
    <div className="inventory-shell">
      <aside className="inventory-side">
        <div className="inventory-side-header">
          <h1>Envanter Yonetimi</h1>
          <p>REPKON uretim</p>
        </div>
        <div className="inventory-nav-list">
          {[
            { id: 'dashboard', label: 'Dashboard' },
            { id: 'products', label: 'Tum Malzemeler' },
            { id: 'low-stock', label: 'Dusuk Stok' },
            { id: 'stock-movement', label: 'Stok Hareketi' },
            { id: 'transactions', label: 'Islem Gecmisi' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              className={`inventory-nav-button${currentView === item.id ? ' active' : ''}`}
              onClick={() => handleNavChange(item.id as View)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="inventory-side-footer">
          <button type="button" className="inventory-btn-outline" onClick={() => navigate('/home')}>
            Ana Menuye Don
          </button>
          <button type="button" className="inventory-btn-outline" onClick={logout}>
            Cikis Yap
          </button>
        </div>
      </aside>
      <div className="inventory-workspace">
        {error && (
          <div className="inventory-banner error" role="alert">
            {error}
          </div>
        )}
        {statusMessage && (
          <div className="inventory-banner success" role="status">
            {statusMessage}
          </div>
        )}
        {isFetching && items.length === 0 ? (
          <div className="inventory-loading">Veriler yukleniyor...</div>
        ) : (
          renderView()
        )}
      </div>
      {isDrawerOpen && <div className="inventory-drawer-backdrop" onClick={closeDrawer} />}
      <div className={`inventory-drawer${isDrawerOpen ? ' open' : ''}`}>
        <div className="inventory-drawer-header">
          <div>
            <p className="inventory-drawer-eyebrow">{editingId ? 'Kayit Guncelle' : 'Yeni Malzeme'}</p>
            <h2>{editingId ? 'Malzeme Bilgilerini Duzenle' : 'Malzeme Ekle'}</h2>
          </div>
          <button type="button" className="inventory-icon-btn" onClick={closeDrawer}>
            Kapat
          </button>
        </div>
        <form className="inventory-form-grid" onSubmit={handleSubmit}>
          <label htmlFor="siraNo">
            Sira No
            <input
              id="siraNo"
              name="siraNo"
              type="number"
              value={formState.siraNo}
              onChange={handleFormChange}
              min={0}
            />
          </label>
          <label htmlFor="kalemNo">
            Kalem No*
            <input
              id="kalemNo"
              name="kalemNo"
              value={formState.kalemNo}
              onChange={handleFormChange}
              required
            />
          </label>
          <label htmlFor="kalemTanim">
            Kalem Tanimi*
            <input
              id="kalemTanim"
              name="kalemTanim"
              value={formState.kalemTanim}
              onChange={handleFormChange}
              required
            />
          </label>
          <label htmlFor="anaGrup">
            Ana Grup*
            <input
              id="anaGrup"
              name="anaGrup"
              value={formState.anaGrup}
              onChange={handleFormChange}
              required
            />
          </label>
          <label htmlFor="araGrup">
            Ara Grup
            <input id="araGrup" name="araGrup" value={formState.araGrup} onChange={handleFormChange} />
          </label>
          <label htmlFor="altGrup">
            Alt Grup
            <input id="altGrup" name="altGrup" value={formState.altGrup} onChange={handleFormChange} />
          </label>
          <label htmlFor="tedarikci">
            Tedarikci
            <input id="tedarikci" name="tedarikci" value={formState.tedarikci} onChange={handleFormChange} />
          </label>
          <label htmlFor="ureticiKodu">
            Uretici Kodu
            <input id="ureticiKodu" name="ureticiKodu" value={formState.ureticiKodu} onChange={handleFormChange} />
          </label>
          <label htmlFor="ureticiKodu2">
            Uretici Kodu 2
            <input id="ureticiKodu2" name="ureticiKodu2" value={formState.ureticiKodu2} onChange={handleFormChange} />
          </label>
          <label htmlFor="lokasyon">
            Lokasyon
            <input id="lokasyon" name="lokasyon" value={formState.lokasyon} onChange={handleFormChange} />
          </label>
          <label htmlFor="stok">
            Stok*
            <input
              id="stok"
              name="stok"
              type="number"
              min={0}
              value={formState.stok}
              onChange={handleFormChange}
              required
            />
          </label>
          <label htmlFor="fiyat">
            Fiyat
            <input
              id="fiyat"
              name="fiyat"
              type="number"
              step="0.01"
              min="0"
              value={formState.fiyat}
              onChange={handleFormChange}
            />
          </label>
          <label htmlFor="durum">
            Durum
            <select id="durum" name="durum" value={formState.durum} onChange={handleFormChange}>
              <option value="aktif">Aktif</option>
              <option value="bakimda">Bakimda</option>
              <option value="taslak">Taslak</option>
            </select>
          </label>
          <label htmlFor="sonKullanimTarihi">
            Son Kullanim Tarihi
            <input
              id="sonKullanimTarihi"
              name="sonKullanimTarihi"
              type="date"
              value={formState.sonKullanimTarihi}
              onChange={handleFormChange}
            />
          </label>
          <label htmlFor="sayimTarihi">
            Sayim Tarihi
            <input
              id="sayimTarihi"
              name="sayimTarihi"
              type="date"
              value={formState.sayimTarihi}
              onChange={handleFormChange}
            />
          </label>
          <label htmlFor="gorselUrl" className="full-width">
            Gorsel URL
            <input id="gorselUrl" name="gorselUrl" value={formState.gorselUrl} onChange={handleFormChange} />
          </label>
          <label htmlFor="olcuAciklama" className="full-width">
            Olcu Aciklamasi*
            <textarea
              id="olcuAciklama"
              name="olcuAciklama"
              rows={3}
              value={formState.olcuAciklama}
              onChange={handleFormChange}
              required
            />
          </label>
          <div className="inventory-drawer-actions full-width">
            <button type="button" className="inventory-btn-outline" onClick={closeDrawer}>
              Vazgec
            </button>
            <button type="submit" className="inventory-btn-primary" disabled={isSaving}>
              {isSaving ? 'Kaydediliyor...' : editingId ? 'Kaydi Guncelle' : 'Malzeme Ekle'}
            </button>
          </div>
        </form>
      </div>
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

