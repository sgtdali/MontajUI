import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../apiConfig';
import './InstructionPanel.css';

type Instruction = {
  instructionID: number;
  talimatNo: string;
  talimatAdi: string;
  olusturmaTarihi: string;
  olusturan?: string | null;
};

type InstructionFormState = {
  talimatNo: string;
  talimatAdi: string;
};

const defaultFormState: InstructionFormState = {
  talimatNo: '',
  talimatAdi: '',
};

const formatDateTime = (value: string) =>
  value ? new Date(value).toLocaleString('tr-TR') : '-';

const InstructionPanel: React.FC = () => {
  const navigate = useNavigate();

  const [items, setItems] = useState<Instruction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [formState, setFormState] = useState<InstructionFormState>(defaultFormState);
  const [editingId, setEditingId] = useState<number | null>(null);

  const isEditing = useMemo(() => editingId !== null, [editingId]);

  const loadItems = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await apiClient.get<Instruction[]>('/api/instructions');
      setItems(response.data);
    } catch (err) {
      console.error('Instructions could not be loaded', err);
      setError('Talimat listesi yuklenemedi.');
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

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFormState((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const validateForm = () => {
    if (formState.talimatNo.trim().length === 0) {
      setError('Talimat numarasi gerekli.');
      return false;
    }
    if (formState.talimatAdi.trim().length === 0) {
      setError('Talimat adi gerekli.');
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
      talimatNo: formState.talimatNo.trim(),
      talimatAdi: formState.talimatAdi.trim(),
    };

    try {
      setIsLoading(true);
      setStatusMessage(null);
      if (isEditing && editingId !== null) {
        await apiClient.put(`/api/instructions/${editingId}`, payload);
        setStatusMessage('Talimat guncellendi.');
      } else {
        await apiClient.post('/api/instructions', payload);
        setStatusMessage('Yeni talimat eklendi.');
      }
      resetForm();
      await loadItems();
    } catch (err) {
      console.error('Instruction save failed', err);
      setError('Talimat kaydedilemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (item: Instruction) => {
    setFormState({
      talimatNo: item.talimatNo,
      talimatAdi: item.talimatAdi,
    });
    setEditingId(item.instructionID);
    setStatusMessage(null);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Bu talimati silmek istediginize emin misiniz?')) {
      return;
    }
    try {
      setIsLoading(true);
      setStatusMessage(null);
      await apiClient.delete(`/api/instructions/${id}`);
      setStatusMessage('Talimat silindi.');
      if (editingId === id) {
        resetForm();
      }
      await loadItems();
    } catch (err) {
      console.error('Instruction delete failed', err);
      setError('Talimat silinemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="instruction-page">
      <header className="instruction-header">
        <div>
          <h1>Talimat Olusturma Paneli</h1>
          <p>Talimatlarinizi olusturun, duzenleyin ve yonetin.</p>
        </div>
        <div className="instruction-header-actions">
          <button
            type="button"
            className="instruction-secondary-button"
            onClick={() => navigate('/home')}
          >
            Ana Navigasyon
          </button>
        </div>
      </header>

      <div className="instruction-layout">
        <section className="instruction-form-card">
          <h2>{isEditing ? 'Talimati Guncelle' : 'Yeni Talimat Ekle'}</h2>
          <p className="instruction-card-subtitle">
            Calisma adimlarini netlestirmek icin talimatlari olusturun ve takimla paylasin.
          </p>
          <form className="instruction-form" onSubmit={handleSubmit}>
            <label htmlFor="talimatNo">Talimat No</label>
            <input
              id="talimatNo"
              name="talimatNo"
              type="text"
              value={formState.talimatNo}
              onChange={handleChange}
              required
            />

            <label htmlFor="talimatAdi">Talimat Adi</label>
            <input
              id="talimatAdi"
              name="talimatAdi"
              type="text"
              value={formState.talimatAdi}
              onChange={handleChange}
              required
            />

            <div className="instruction-form-actions">
              <button type="submit" disabled={isLoading}>
                {isEditing ? 'Guncelle' : 'Ekle'}
              </button>
              {isEditing && (
                <button
                  type="button"
                  className="instruction-secondary-button"
                  onClick={resetForm}
                >
                  Iptal
                </button>
              )}
            </div>
          </form>

          {statusMessage && (
            <div className="instruction-status success" role="status">
              {statusMessage}
            </div>
          )}
          {error && (
            <div className="instruction-status error" role="alert">
              {error}
            </div>
          )}
        </section>

        <section className="instruction-table-card">
          <div className="instruction-table-header">
            <h2>Kayitli Talimatlar</h2>
            <button
              type="button"
              className="instruction-refresh-button"
              onClick={() => void loadItems()}
              disabled={isLoading}
            >
              {isLoading ? 'Yukleniyor...' : 'Yenile'}
            </button>
          </div>

          <div className="instruction-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Talimat No</th>
                  <th>Talimat Adi</th>
                  <th>Olusturma Tarihi</th>
                  <th>Olusturan</th>
                  <th>Islemler</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="empty">
                      Kayit bulunamadi.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.instructionID}>
                      <td>{item.talimatNo}</td>
                      <td>{item.talimatAdi}</td>
                      <td>{formatDateTime(item.olusturmaTarihi)}</td>
                      <td>{item.olusturan ?? '-'}</td>
                      <td>
                        <button
                          type="button"
                          className="instruction-action-button"
                          onClick={() => handleEdit(item)}
                        >
                          Duzenle
                        </button>
                        <button
                          type="button"
                          className="instruction-action-button delete"
                          onClick={() => handleDelete(item.instructionID)}
                        >
                          Sil
                        </button>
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

export default InstructionPanel;
