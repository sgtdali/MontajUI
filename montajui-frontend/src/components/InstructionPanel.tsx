import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../apiConfig';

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

type DialogFormState = {
  projeKodu: string;
  montajKismi: string;
  makineBilgisi: string;
};

const defaultFormState: InstructionFormState = {
  talimatNo: '',
  talimatAdi: '',
};

const defaultDialogState: DialogFormState = {
  projeKodu: '',
  montajKismi: '',
  makineBilgisi: '',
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
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [dialogState, setDialogState] = useState<DialogFormState>(defaultDialogState);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [dialogLoading, setDialogLoading] = useState(false);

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

  const closeDialog = () => {
    setDialogState(defaultDialogState);
    setDialogError(null);
    setDialogLoading(false);
    setIsDialogOpen(false);
  };

  const openDialog = () => {
    setDialogError(null);
    setDialogState(defaultDialogState);
    setIsDialogOpen(true);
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

  const handleDialogChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setDialogState((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleDialogSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (dialogState.projeKodu.trim().length === 0) {
      setDialogError('PROJE_KODU gerekli.');
      return;
    }
    setDialogLoading(true);
    setDialogError(null);
    try {
      const response = await apiClient.get('/api/instruction-plans/xml', {
        params: {
          projectCode: dialogState.projeKodu.trim(),
          montajKismi: dialogState.montajKismi.trim(),
          makineBilgisi: dialogState.makineBilgisi.trim(),
        },
        responseType: 'blob',
      });
      const fileName = `instruction-plan-${dialogState.projeKodu.trim().replace(/\\s+/g, '_')}.xml`;
      const blob = new Blob([response.data], { type: 'application/xml' });
      const href = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = href;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(href);
      setStatusMessage('XML indirildi.');
      closeDialog();
    } catch (err) {
      console.error('Instruction plan export failed', err);
      setDialogError('XML olusturulamadi.');
    } finally {
      setDialogLoading(false);
    }
  };

  const pageClasses =
    'min-h-screen bg-gradient-to-b from-[#f2f6ff] via-[#f9fbff] to-[#f1f4ff] px-4 py-10 sm:px-6 lg:px-10';
  const headerCardClasses =
    'mx-auto flex w-full max-w-6xl flex-col gap-6 rounded-[26px] bg-white/95 p-8 shadow-2xl ring-1 ring-white/60 lg:flex-row lg:items-center lg:justify-between';
  const secondaryPillButton =
    'inline-flex items-center justify-center rounded-full border border-inventory-border-subtle px-6 py-2 text-sm font-semibold text-inventory-text-main transition hover:bg-inventory-bg/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-inventory-border-subtle';
  const primaryPillButton =
    'inline-flex items-center justify-center rounded-full bg-[#7c3aed] px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-[#7c3aed]/30 transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7c3aed] disabled:opacity-60';
  const formCardClasses =
    'rounded-[20px] border border-white/60 bg-white/90 p-6 shadow-xl shadow-indigo-100/60 backdrop-blur';
  const labelClasses = 'text-sm font-semibold text-[#34405c]';
  const inputClasses =
    'w-full rounded-xl border border-[#865fff2e] bg-[#865fff0a] px-4 py-3 text-sm text-inventory-text-main shadow-sm transition focus:border-[#7c3aed] focus:bg-white focus:ring-2 focus:ring-[#7c3aed33] outline-none';
  const tableWrapperClasses =
    'overflow-hidden rounded-[20px] border border-white/60 bg-white/95 p-0 shadow-xl shadow-indigo-100/50 backdrop-blur';
  const statusBoxClasses = 'mt-4 rounded-xl px-4 py-3 text-sm font-semibold';
  const refreshButtonClasses =
    'inline-flex items-center justify-center rounded-full bg-teal-500 px-5 py-2 text-sm font-semibold text-white shadow shadow-teal-500/30 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60';
  const actionButtonClasses =
    'inline-flex items-center justify-center rounded-full bg-[#8266ff28] px-4 py-1.5 text-xs font-semibold text-[#4a33aa] transition hover:bg-[#8266ff40]';
  const deleteButtonClasses =
    'inline-flex items-center justify-center rounded-full bg-red-100 px-4 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-200';
  const statusSuccessClasses = `${statusBoxClasses} bg-[rgba(46,204,113,0.14)] text-[#276543]`;
  const statusErrorClasses = `${statusBoxClasses} bg-[rgba(220,53,69,0.16)] text-[#aa1d2b]`;

  return (
    <div className={pageClasses}>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header className={headerCardClasses}>
          <div className="space-y-4 text-inventory-text-main">
            <div className="space-y-2">
              <p className="text-sm font-medium text-[#4d5a76]">Talimat Yönetim Sistemi</p>
              <h1 className="text-3xl font-semibold text-[#1f2a44]">Talimat Olusturma Paneli</h1>
            </div>
            <p className="max-w-xl text-sm text-[#4d5a76]">
              Talimatlarinizi olusturun, guncelleyin ve ekiplerinizle paylasin. Kritik calisma adimlarini
              her zaman guncel tutun.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={secondaryPillButton} onClick={() => navigate('/home')}>
              Ana Navigasyon
            </button>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[360px,1fr]">
          <section className={formCardClasses}>
            <h2 className="text-xl font-semibold text-[#1f2a44]">
              {isEditing ? 'Talimati Guncelle' : 'Yeni Talimat Ekle'}
            </h2>
            <p className="mt-2 text-sm text-[#5d6a86]">
              Calisma adimlarini netlestirmek icin talimatlari olusturun ve takimla paylasin.
            </p>

            <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label htmlFor="talimatNo" className={labelClasses}>
                  Talimat No
                </label>
                <input
                  id="talimatNo"
                  name="talimatNo"
                  type="text"
                  value={formState.talimatNo}
                  onChange={handleChange}
                  required
                  className={inputClasses}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="talimatAdi" className={labelClasses}>
                  Talimat Adi
                </label>
                <input
                  id="talimatAdi"
                  name="talimatAdi"
                  type="text"
                  value={formState.talimatAdi}
                  onChange={handleChange}
                  required
                  className={inputClasses}
                />
              </div>

              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                <button type="submit" disabled={isLoading} className={primaryPillButton}>
                  {isEditing ? 'Guncelle' : 'Ekle'}
                </button>
                {isEditing && (
                  <button type="button" className={secondaryPillButton} onClick={resetForm}>
                    Iptal
                  </button>
                )}
              </div>
            </form>

            {statusMessage && (
              <div className={statusSuccessClasses} role="status">
                {statusMessage}
              </div>
            )}
            {error && (
              <div className={statusErrorClasses} role="alert">
                {error}
              </div>
            )}
          </section>

          <section className={tableWrapperClasses}>
            <div className="flex flex-col gap-4 border-b border-inventory-border-subtle/50 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold text-[#1f2a44]">Kayitli Talimatlar</h2>
                <p className="text-sm text-[#5d6a86]">Var olan talimatlari goruntuleyin ve yonetin.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  className={refreshButtonClasses}
                  onClick={() => void loadItems()}
                  disabled={isLoading}
                >
                  {isLoading ? 'Yukleniyor...' : 'Yenile'}
                </button>
                <button type="button" className={secondaryPillButton} onClick={openDialog}>
                  Yeni Plan
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-inventory-border-subtle text-sm">
                <thead className="bg-[#f4f1ff] text-xs font-semibold uppercase tracking-wide text-[#1f2a44]">
                  <tr>
                    <th className="px-6 py-3 text-left">Talimat No</th>
                    <th className="px-6 py-3 text-left">Talimat Adi</th>
                    <th className="px-6 py-3 text-left">Olusturma Tarihi</th>
                    <th className="px-6 py-3 text-left">Olusturan</th>
                    <th className="px-6 py-3 text-left">Islemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-inventory-border-subtle bg-white/70">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-6 text-center text-sm text-[#6f7a96]">
                        Kayit bulunamadi.
                      </td>
                    </tr>
                  ) : (
                    items.map((item) => (
                      <tr key={item.instructionID}>
                        <td className="px-6 py-4 font-semibold text-inventory-text-main">{item.talimatNo}</td>
                        <td className="px-6 py-4 text-inventory-text-main">{item.talimatAdi}</td>
                        <td className="px-6 py-4 text-inventory-text-muted">{formatDateTime(item.olusturmaTarihi)}</td>
                        <td className="px-6 py-4 text-inventory-text-muted">{item.olusturan ?? '-'}</td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-2">
                            <button type="button" className={actionButtonClasses} onClick={() => handleEdit(item)}>
                              Duzenle
                            </button>
                            <button
                              type="button"
                              className={deleteButtonClasses}
                              onClick={() => handleDelete(item.instructionID)}
                            >
                              Sil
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
          </div>
          {isDialogOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div className="w-full max-w-md rounded-3xl bg-white p-6 text-sm shadow-xl">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-[#1f2a44]">Yeni Talimat Planı</h3>
                    <button
                      type="button"
                      className="text-inventory-text-muted hover:text-[#1f2a44]"
                      onClick={closeDialog}
                    >
                      Kapat
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-[#6f7a96]">
                    Proje, montaj ve makine bilgilerini belirleyin.
                  </p>
                  <form className="mt-4 space-y-4" onSubmit={handleDialogSubmit}>
                    <div className="space-y-1">
                      <label htmlFor="projeKodu" className="text-xs font-semibold text-[#34405c]">
                        PROJE_KODU
                      </label>
                      <input
                        id="projeKodu"
                        name="projeKodu"
                        value={dialogState.projeKodu}
                        onChange={handleDialogChange}
                        className="w-full rounded-xl border border-inventory-border-subtle px-3 py-2 text-sm text-inventory-text-main shadow-sm outline-none focus:border-[#7c3aed] focus:ring-1 focus:ring-[#7c3aed33]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="montajKismi" className="text-xs font-semibold text-[#34405c]">
                        MONTAJ_KISMI
                      </label>
                      <input
                        id="montajKismi"
                        name="montajKismi"
                        value={dialogState.montajKismi}
                        onChange={handleDialogChange}
                        className="w-full rounded-xl border border-inventory-border-subtle px-3 py-2 text-sm text-inventory-text-main shadow-sm outline-none focus:border-[#7c3aed] focus:ring-1 focus:ring-[#7c3aed33]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="makineBilgisi" className="text-xs font-semibold text-[#34405c]">
                        MAKİNE_BİLGİSİ
                      </label>
                      <input
                        id="makineBilgisi"
                        name="makineBilgisi"
                        value={dialogState.makineBilgisi}
                        onChange={handleDialogChange}
                        className="w-full rounded-xl border border-inventory-border-subtle px-3 py-2 text-sm text-inventory-text-main shadow-sm outline-none focus:border-[#7c3aed] focus:ring-1 focus:ring-[#7c3aed33]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-3 pt-2">
                      <button type="submit" className={primaryPillButton} disabled={dialogLoading}>
                        {dialogLoading ? 'Hazirlaniyor...' : 'Kaydet'}
                      </button>
                      <button type="button" className={secondaryPillButton} onClick={closeDialog} disabled={dialogLoading}>
                        Iptal
                      </button>
                    </div>
                    {dialogError && (
                      <p className="text-xs font-semibold text-red-600">{dialogError}</p>
                    )}
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
  );
};

export default InstructionPanel;
