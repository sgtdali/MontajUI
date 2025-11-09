import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../apiConfig';
import { useAuth } from '../context/AuthContext';
import './EquipmentList.css';

type EquipmentItem = {
  equipmentItemID: number;
  siraNo: number;
  kalemNo: string;
  kalemTanim: string;
  olcuAciklama: string;
};

type EquipmentFormState = {
  siraNo: string;
  kalemNo: string;
  kalemTanim: string;
  olcuAciklama: string;
};

const defaultFormState: EquipmentFormState = {
  siraNo: '',
  kalemNo: '',
  kalemTanim: '',
  olcuAciklama: '',
};

const EquipmentList: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const role = user?.role?.toLowerCase();
  const canEdit = role === 'admin' || role === 'tooluser';

  const [items, setItems] = useState<EquipmentItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [formState, setFormState] = useState<EquipmentFormState>(defaultFormState);
  const [editingId, setEditingId] = useState<number | null>(null);
  const isEditing = useMemo(() => editingId !== null, [editingId]);

  const loadItems = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await apiClient.get<EquipmentItem[]>('/api/equipmentitems');
      setItems(response.data);
    } catch (err) {
      console.error('Equipment items could not be loaded', err);
      setError('Aparat/ekipman listesi yuklenemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadItems();
  }, []);

  const resetForm = () => {
    setFormState(defaultFormState);
    setEditingId(null);
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setFormState((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const validateForm = () => {
    if (formState.kalemNo.trim().length === 0) {
      setError('Kalem numarasi gerekli.');
      return false;
    }
    if (formState.kalemTanim.trim().length === 0) {
      setError('Kalem tanimi gerekli.');
      return false;
    }
    if (formState.olcuAciklama.trim().length === 0) {
      setError('Olcu aciklamasi gerekli.');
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
    };

    try {
      setIsLoading(true);
      setStatusMessage(null);
      if (isEditing && editingId !== null) {
        await apiClient.put(`/api/equipmentitems/${editingId}`, payload);
        setStatusMessage('Kayit guncellendi.');
      } else {
        await apiClient.post('/api/equipmentitems', payload);
        setStatusMessage('Yeni kayit eklendi.');
      }
      resetForm();
      await loadItems();
    } catch (err) {
      console.error('Equipment item save failed', err);
      setError('Kayit kaydedilemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (item: EquipmentItem) => {
    setFormState({
      siraNo: item.siraNo.toString(),
      kalemNo: item.kalemNo,
      kalemTanim: item.kalemTanim,
      olcuAciklama: item.olcuAciklama,
    });
    setEditingId(item.equipmentItemID);
    setStatusMessage(null);
  };

  const handleDelete = async (id: number) => {
    if (!canEdit) {
      return;
    }
    if (!window.confirm('Bu kaydi silmek istediginize emin misiniz?')) {
      return;
    }
    try {
      setIsLoading(true);
      setStatusMessage(null);
      await apiClient.delete(`/api/equipmentitems/${id}`);
      setStatusMessage('Kayit silindi.');
      if (editingId === id) {
        resetForm();
      }
      await loadItems();
    } catch (err) {
      console.error('Equipment item delete failed', err);
      setError('Kayit silinemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrimaryAction = () => {
    if (role === 'tooluser') {
      logout();
      return;
    }
    navigate('/home');
  };

  return (
    <div className='equipment-page'>
      <header className='equipment-header'>
        <div>
          <h1>Aparat / Ekipman</h1>
          <p>Urun listelerini yonetin.</p>
        </div>
        <div className='equipment-header-actions'>
          <button
            type='button'
            className='equipment-secondary-button'
            onClick={handlePrimaryAction}
          >
            {role === 'tooluser' ? 'Cikis Yap' : 'Ana Navigasyon'}
          </button>
        </div>
      </header>

      <div className='equipment-layout'>
        {canEdit ? (
          <section className='equipment-form-card'>
            <h2>{isEditing ? 'Kaydi Guncelle' : 'Yeni Kayit Ekle'}</h2>
            <p className='equipment-card-subtitle'>
              Aparat ve ekipman envanterini duzenli tutmak icin yeni kalemler ekleyin ya da var olanlari guncelleyin.
            </p>
            <form className='equipment-form' onSubmit={handleSubmit}>
              <label htmlFor='siraNo'>Sira No</label>
              <input
                id='siraNo'
                name='siraNo'
                type='number'
                value={formState.siraNo}
                onChange={handleChange}
                min={0}
              />

              <label htmlFor='kalemNo'>Kalem No</label>
              <input
                id='kalemNo'
                name='kalemNo'
                type='text'
                value={formState.kalemNo}
                onChange={handleChange}
                required
              />

              <label htmlFor='kalemTanim'>Kalem Tanimi</label>
              <input
                id='kalemTanim'
                name='kalemTanim'
                type='text'
                value={formState.kalemTanim}
                onChange={handleChange}
                required
              />

              <label htmlFor='olcuAciklama'>Olcu Aciklamasi</label>
              <textarea
                id='olcuAciklama'
                name='olcuAciklama'
                rows={3}
                value={formState.olcuAciklama}
                onChange={handleChange}
                required
              />

              <div className='equipment-form-actions'>
                <button type='submit' disabled={isLoading}>
                  {isEditing ? 'Guncelle' : 'Ekle'}
                </button>
                {isEditing && (
                  <button
                    type='button'
                    className='equipment-secondary-button'
                    onClick={resetForm}
                  >
                    Iptal
                  </button>
                )}
              </div>
            </form>

            {statusMessage && (
              <div className='equipment-status success' role='status'>
                {statusMessage}
              </div>
            )}
            {error && (
              <div className='equipment-status error' role='alert'>
                {error}
              </div>
            )}
          </section>
        ) : (
          <section className='equipment-form-card read-only'>
            <h2>Salt Okunur Mod</h2>
            <p>
              Bu listeyi goruntuleyebilirsiniz ancak kayit ekleme, guncelleme veya silme yetkiniz bulunmuyor.
            </p>
          </section>
        )}

        <section className='equipment-table-card'>
          <div className='equipment-table-header'>
            <h2>Kayitli Urunler</h2>
            <button
              type='button'
              className='equipment-refresh-button'
              onClick={() => void loadItems()}
              disabled={isLoading}
            >
              {isLoading ? 'Yukleniyor...' : 'Yenile'}
            </button>
          </div>

          {!canEdit && error && (
            <div className='equipment-status error' role='alert'>
              {error}
            </div>
          )}

          <div className='equipment-table-wrapper'>
            <table>
              <thead>
                <tr>
                  <th>Sira No</th>
                  <th>Kalem No</th>
                  <th>Kalem Tanimi</th>
                  <th>Olcu Aciklamasi</th>
                  <th>Islemler</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className='empty'>
                      Kayit bulunamadi.
                    </td>
                  </tr>
                ) : (
                    items.map((item) => (
                      <tr key={item.equipmentItemID}>
                        <td>{item.siraNo}</td>
                        <td>{item.kalemNo}</td>
                        <td>{item.kalemTanim}</td>
                        <td>{item.olcuAciklama}</td>
                        <td>
                          {canEdit ? (
                            <>
                              <button
                                type='button'
                                className='equipment-action-button'
                                onClick={() => handleEdit(item)}
                              >
                                Duzenle
                              </button>
                              <button
                                type='button'
                                className='equipment-action-button delete'
                                onClick={() => handleDelete(item.equipmentItemID)}
                              >
                                Sil
                              </button>
                            </>
                          ) : (
                            <span className='equipment-readonly'>Yalnizca goruntuleme</span>
                          )}
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

export default EquipmentList;

