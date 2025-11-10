import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../apiConfig';
import { useAuth } from '../context/AuthContext';
import Modal from './Modal';
import './EquipmentList.css';

type EquipmentStatus = 'aktif' | 'bakimda' | 'taslak';
type EquipmentStatusFilter = EquipmentStatus | 'all';
type EquipmentSortOrder = 'alphabetical' | 'stock-desc' | 'stock-asc';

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

type MovementTab = 'dashboard' | 'inventory';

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

const statusFilterOptions: Array<{ id: EquipmentStatusFilter; label: string }> = [
  { id: 'all', label: 'TÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼mÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼' },
  { id: 'aktif', label: 'Aktif' },
  { id: 'bakimda', label: 'BakÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±mda' },
  { id: 'taslak', label: 'Taslak' },
];

const sortOptions: Array<{ value: EquipmentSortOrder; label: string }> = [
  { value: 'alphabetical', label: 'Alfabetik: A-Z' },
  { value: 'stock-desc', label: 'Stok: Coktan Aza' },
  { value: 'stock-asc', label: 'Stok: Azdan Coka' },
];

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

const EquipmentList: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const role = user?.role?.toLowerCase() ?? '';
  const isToolUser = role === 'tooluser';
  const canEdit = ['admin', 'tooluser'].includes(role);
  const [activeTab, setActiveTab] = useState<MovementTab>('dashboard');

  const [items, setItems] = useState<EquipmentItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<EquipmentStatusFilter>('all');
  const [groupFilter, setGroupFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState<EquipmentSortOrder>('alphabetical');
  const [isDrawerOpen, setDrawerOpen] = useState(false);

  const [formState, setFormState] = useState<EquipmentFormState>(defaultFormState);
  const [editingId, setEditingId] = useState<number | null>(null);

  const loadItems = async () => {
    try {
      setIsFetching(true);
      setError(null);
      const response = await apiClient.get<EquipmentItem[]>('/api/equipmentitems');
      setItems(response.data);
    } catch (err) {
      console.error('Equipment items could not be loaded', err);
      setError('Aparat/ekipman listesi yuklenemedi.');
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => {
    void loadItems();
  }, []);

  const resetForm = () => {
    setFormState(defaultFormState);
    setEditingId(null);
  };

  const handleImportButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleCsvFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !canEdit) {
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
      setStatusMessage('CSV import iÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¸lemi tamamlandÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±.');
      await loadItems();
    } catch (err) {
      console.error('Equipment CSV import failed', err);
      setError('CSV dosyasÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â± yÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼klenemedi.');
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
      setError('Kalem numarasÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â± gerekli.');
      return false;
    }
    if (!formState.kalemTanim.trim()) {
      setError('Kalem tanÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±mÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â± gerekli.');
      return false;
    }
    if (!formState.olcuAciklama.trim()) {
      setError('ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã¢â‚¬Å“lÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â§ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼ aÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â§ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±klamasÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â± gerekli.');
      return false;
    }
    if (!formState.anaGrup.trim()) {
      setError('Ana grup bilgisi gerekli.');
      return false;
    }
    if (!formState.stok.trim()) {
      setError('Stok miktarÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â± gerekli.');
      return false;
    }
    setError(null);
    return true;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canEdit) {
      return;
    }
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
        setStatusMessage('Malzeme kaydÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â± gÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼ncellendi.');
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
    if (!canEdit) {
      return;
    }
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
    if (!canEdit) {
      return;
    }
    const confirmation = window.confirm('Bu malzemeyi silmek istediÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¸inizden emin misiniz?');
    if (!confirmation) {
      return;
    }
    try {
      setDeletingId(id);
      await apiClient.delete(`/api/equipmentitems/${id}`);
      setStatusMessage('Malzeme kaydÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â± silindi.');
      await loadItems();
    } catch (err) {
      console.error('Equipment item delete failed', err);
      setError('Malzeme silinemedi.');
    } finally {
      setDeletingId(null);
    }
  };

  const statusCounts = useMemo(() => {
    const counts = {
      aktif: 0,
      bakimda: 0,
      taslak: 0,
    };
    items.forEach((item) => {
      const status = normalizeStatus(item.durum);
      counts[status] += 1;
    });
    return {
      total: items.length,
      ...counts,
    };
  }, [items]);

  const groupOptions = useMemo(() => {
    const unique = new Set<string>();
    items.forEach((item) => {
      if (item.anaGrup) {
        unique.add(item.anaGrup);
      }
    });
    return ['all', ...Array.from(unique)];
  }, [items]);

  const locationOptions = useMemo(() => {
    const unique = new Set<string>();
    items.forEach((item) => {
      if (item.lokasyon) {
        unique.add(item.lokasyon);
      }
    });
    return ['all', ...Array.from(unique)];
  }, [items]);

  const filteredItems = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    const base = items.filter((item) => {
      const status = normalizeStatus(item.durum);
      if (statusFilter !== 'all' && status !== statusFilter) {
        return false;
      }
      if (groupFilter !== 'all' && (item.anaGrup ?? '') !== groupFilter) {
        return false;
      }
      if (locationFilter !== 'all' && (item.lokasyon ?? '') !== locationFilter) {
        return false;
      }
      if (!normalizedSearch.length) {
        return true;
      }
      const haystack = [
        item.kalemNo,
        item.kalemTanim,
        item.anaGrup,
        item.araGrup,
        item.altGrup,
        item.tedarikci,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedSearch);
    });

    const sorted = [...base];
    switch (sortOrder) {
      case 'stock-desc':
        sorted.sort((a, b) => (b.stok ?? 0) - (a.stok ?? 0));
        break;
      case 'stock-asc':
        sorted.sort((a, b) => (a.stok ?? 0) - (b.stok ?? 0));
        break;
      case 'alphabetical':
      default:
        sorted.sort((a, b) => a.kalemTanim.localeCompare(b.kalemTanim, 'tr'));
        break;
    }
    return sorted;
  }, [items, statusFilter, groupFilter, locationFilter, searchTerm, sortOrder]);


  return (
    <div className="inventory-app">
      <header className="inventory-topbar">
        <div className="inventory-topbar-left">
          <div className="inventory-logo">REPKON</div>
        </div>
                        <nav className="inventory-topbar-center" aria-label="Ana sekmeler">
          <button
            type="button"
            className={`inventory-nav-tab${activeTab === 'dashboard' ? ' inventory-nav-tab--active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            Dashboard
          </button>
          <button
            type="button"
            className={`inventory-nav-tab${activeTab === 'inventory' ? ' inventory-nav-tab--active' : ''}`}
            onClick={() => setActiveTab('inventory')}
          >
            Envanter
          </button>
        </nav>
        <div className="inventory-topbar-right">
          {isToolUser ? (
            <button type="button" className="inventory-btn-outline" onClick={logout}>
              Çıkış Yap
            </button>
          ) : (
            <button type="button" className="inventory-btn-outline" onClick={() => navigate('/home')}>
              Ana Menüye Dön
            </button>
          )}
        </div>
      </header>
      {canEdit && (
        <input
          type="file"
          accept=".csv,text/csv"
          ref={fileInputRef}
          className="inventory-file-input"
          onChange={handleCsvFileChange}
        />
      )}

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

      <main className="inventory-layout">
        <aside className="inventory-sidebar">
          <header className="inventory-sidebar-header">
            <h1>Malzeme</h1>
            <div className="inventory-sidebar-subtitle">
              <span className="inventory-badge">{formatNumber(statusCounts.total)}</span>
              toplam malzeme
            </div>
          </header>

          <section className="inventory-filter-group">
            <p className="inventory-filter-title">Malzeme Durumu</p>
            <div className="inventory-chip-row">
              {statusFilterOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`inventory-chip${statusFilter === option.id ? ' inventory-chip--active' : ''}`}
                  onClick={() => setStatusFilter(option.id)}
                >
                  <span>{option.label}</span>
                  <span className="inventory-chip-count">
                    {formatNumber(option.id === 'all' ? statusCounts.total : statusCounts[option.id])}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="inventory-filter-group">
            <p className="inventory-filter-title">SÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±rala</p>
            <select
              className="inventory-pill-select"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value as EquipmentSortOrder)}
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </section>

          <section className="inventory-filter-group">
            <p className="inventory-filter-title">Kategori</p>
            <select
              className="inventory-pill-select"
              value={groupFilter}
              onChange={(event) => setGroupFilter(event.target.value)}
            >
              {groupOptions.map((option) => (
                <option key={option} value={option}>
                  {option === 'all' ? 'TÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼m Kategoriler' : option}
                </option>
              ))}
            </select>
          </section>

          <section className="inventory-filter-group">
            <p className="inventory-filter-title">Lokasyon</p>
            <select
              className="inventory-pill-select"
              value={locationFilter}
              onChange={(event) => setLocationFilter(event.target.value)}
            >
              {locationOptions.map((option) => (
                <option key={option} value={option}>
                  {option === 'all' ? 'TÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼m Lokasyonlar' : option}
                </option>
              ))}
            </select>
          </section>

          <button
            type="button"
            className="inventory-btn-outline inventory-btn-outline--full"
            onClick={() => {
              setStatusFilter('all');
              setGroupFilter('all');
              setLocationFilter('all');
              setSortOrder('alphabetical');
              setSearchTerm('');
            }}
          >
            Temizle
          </button>
        </aside>

        <section className="inventory-content">
          <div className="inventory-content-header">
            <div className="inventory-search-wrapper">
              <input
                type="search"
                placeholder="Malzeme ara"
                className="inventory-search-input"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
              <button
                type="button"
                className="inventory-btn-secondary"
                onClick={() => void loadItems()}
                disabled={isFetching}
              >
                {isFetching ? 'YÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼kleniyor...' : 'Tara'}
              </button>
            </div>
            <div className="inventory-content-header-right">
              <div className="inventory-view-toggle" aria-label="GÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¶rÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼nÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼m seÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â§enekleri">
                <button type="button" className="inventory-view-btn inventory-view-btn--active">
                  List
                </button>
                <button type="button" className="inventory-view-btn">
                  Grid
                </button>
                <button type="button" className="inventory-view-btn">
                  ...
                </button>
              </div>
              {canEdit && (
                <>
                  <button
                    type="button"
                    className="inventory-btn-secondary"
                    onClick={handleImportButtonClick}
                    disabled={isImporting}
                  >
                    {isImporting ? 'YÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼kleniyor...' : 'CSV ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â°ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â§e Aktar'}
                  </button>
                  <button type="button" className="inventory-btn-primary" onClick={openDrawerForCreate}>
                    Malzeme Ekle
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="inventory-material-list">
            {filteredItems.length === 0 ? (
              <div className="inventory-empty-state">
                <p>Filtrelere uygun malzeme bulunamadÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±.</p>
                <button type="button" onClick={() => void loadItems()}>
                  Listeyi Yenile
                </button>
              </div>
            ) : (
              filteredItems.map((item) => (
                <article key={item.equipmentItemID} className="material-card">
                  <div className="material-card__left">
                    <div className="material-thumb">
                      {item.gorselUrl ? (
                        <img src={item.gorselUrl} alt={item.kalemTanim} />
                      ) : (
                        <span>{item.kalemTanim.slice(0, 1)}</span>
                      )}
                    </div>
                    <div>
                      <div className="material-name">{item.kalemTanim}</div>
                      <div className="material-meta">
                        {(item.anaGrup ?? 'Kategori yok')}
                        {' - Stok MiktarÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±: '}
                        <span className="material-meta__strong">
                          {formatNumber(item.stok ?? 0)}
                          {' Adet'}
                        </span>
                        {item.fiyat ? (
                          <>
                            {' ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ Fiyat: '}
                            <span className="material-meta__strong">{formatCurrency(item.fiyat)}</span>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  <div className="material-card__middle">
                    <div className="material-label">Son Kullanim Tarihi</div>
                    <div className="material-value">{formatDate(item.sonKullanimTarihi)}</div>
                  </div>
                  <div className="material-card__middle">
                    <div className="material-label">Depo Lokasyonu</div>
                    <div className="material-value">
                      {item.lokasyon ?? '-'}
                      {item.sayimTarihi && (
                        <span className="material-value-sub">
                          SayÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±m: {formatDate(item.sayimTarihi)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="material-card__right">
                    {canEdit ? (
                      <div className="material-card__actions">
                        <button type="button" className="inventory-icon-btn" onClick={() => handleEdit(item)}>
                          DÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼zenle
                        </button>
                        <button
                          type="button"
                          className="inventory-icon-btn danger"
                          onClick={() => handleDelete(item.equipmentItemID)}
                          disabled={deletingId === item.equipmentItemID}
                        >
                          {deletingId === item.equipmentItemID ? '...' : 'Sil'}
                        </button>
                      </div>
                    ) : (
                      <button type="button" className="inventory-icon-btn inventory-icon-btn--ghost" disabled>
                        ...
                      </button>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </main>

      {isDrawerOpen && <div className="inventory-drawer-backdrop" onClick={closeDrawer} />}

      <div className={`inventory-drawer${isDrawerOpen ? ' open' : ''}`}>
        <div className="inventory-drawer-header">
          <div>
            <p className="inventory-drawer-eyebrow">{editingId ? 'KayÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±t GÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼ncelle' : 'Yeni Malzeme'}</p>
            <h2>{editingId ? 'Malzeme Bilgilerini DÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼zenle' : 'Malzeme Ekle'}</h2>
          </div>
          <button type="button" className="inventory-icon-btn" onClick={closeDrawer}>
            Kapat
          </button>
        </div>

        <form className="inventory-form-grid" onSubmit={handleSubmit}>
          <label htmlFor="siraNo">
            SÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±ra No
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
            Kalem TanÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±mÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±*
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
            TedarikÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â§i
            <input id="tedarikci" name="tedarikci" value={formState.tedarikci} onChange={handleFormChange} />
          </label>

          <label htmlFor="ureticiKodu">
            ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã¢â‚¬Å“retici Kodu
            <input id="ureticiKodu" name="ureticiKodu" value={formState.ureticiKodu} onChange={handleFormChange} />
          </label>

          <label htmlFor="ureticiKodu2">
            ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã¢â‚¬Å“retici Kodu 2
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
              <option value="bakimda">BakÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±mda</option>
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
            SayÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±m Tarihi
            <input
              id="sayimTarihi"
              name="sayimTarihi"
              type="date"
              value={formState.sayimTarihi}
              onChange={handleFormChange}
            />
          </label>

          <label htmlFor="gorselUrl" className="full-width">
            GÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¶rsel URL
            <input id="gorselUrl" name="gorselUrl" value={formState.gorselUrl} onChange={handleFormChange} />
          </label>

          <label htmlFor="olcuAciklama" className="full-width">
            ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã¢â‚¬Å“lÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â§ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼ AÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â§ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±klamasÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â±*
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
              VazgeÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â§
            </button>
            <button type="submit" className="inventory-btn-primary" disabled={isSaving}>
              {isSaving ? 'Kaydediliyor...' : editingId ? 'KaydÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â± GÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¼ncelle' : 'Malzeme Ekle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EquipmentList;



