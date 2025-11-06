import React, {
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { usePersonnelFilters } from '../../context/PersonnelFiltersContext';
import PersonnelFilterBar from './PersonnelFilterBar';
import { usePersonnelList } from '../../hooks/usePersonnelData';
import Modal from '../Modal';
import { bulkCreatePersonnel, createPersonnel, deletePersonnel } from '../../api/personnel';
import type {
  PersonnelCsvRecord,
  PersonnelEmploymentStatus,
  PersonnelRequestPayload,
} from '../../types/personnel';
import { useAuth } from '../../context/AuthContext';

type NewPersonFormState = {
  firstName: string;
  lastName: string;
  department: 'Kurulum' | 'Montaj';
  role: 'Akiskan Operatoru' | 'Elektrik Operatoru' | 'Kurulum Muhendisi' | 'Mekanik Operatoru' | 'Montaj Muhendisi';
  employmentStatus: PersonnelEmploymentStatus;
};

const PersonnelListView: React.FC = () => {
  const { filters, setSelectedPersonnel } = usePersonnelFilters();
  const navigate = useNavigate();
  const { user } = useAuth();

  const query = useMemo(
    () => ({
      department: filters.department,
      search: filters.search,
      includeMetrics: true,
      metricsStartDate: filters.startDate,
      metricsEndDate: filters.endDate,
    }),
    [filters.department, filters.search, filters.startDate, filters.endDate],
  );

  const {
    data: personnelList,
    isLoading,
    error,
    reload,
  } = usePersonnelList(query);

  const [isNewModalOpen, setNewModalOpen] = useState(false);
  const [newPersonError, setNewPersonError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
  const [deleteTargetName, setDeleteTargetName] = useState<string>('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [newPersonForm, setNewPersonForm] = useState<NewPersonFormState>({
    firstName: '',
    lastName: '',
    department: 'Kurulum',
    role: 'Akiskan Operatoru',
    employmentStatus: 'Active',
  });
  const roleOptions = useMemo(
    () => (newPersonForm.department === 'Montaj'
      ? ['Mekanik Operatoru', 'Montaj Muhendisi']
      : ['Akiskan Operatoru', 'Elektrik Operatoru', 'Kurulum Muhendisi']),
    [newPersonForm.department],
  );

  const openNewModal = () => {
    setNewPersonError(null);
    setNewPersonForm({
      firstName: '',
      lastName: '',
      department: 'Kurulum',
      role: 'Akiskan Operatoru',
      employmentStatus: 'Active',
    });
    setNewModalOpen(true);
  };

  const closeNewModal = () => {
    if (isCreating) {
      return;
    }
    setNewModalOpen(false);
  };

  const handleNewPersonChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setNewPersonForm((prev) => {
      if (name === 'department') {
        const nextDepartment = value as NewPersonFormState['department'];
        const nextRole = nextDepartment === 'Montaj'
          ? 'Mekanik Operatoru'
          : 'Akiskan Operatoru';
        return {
          ...prev,
          department: nextDepartment,
          role: nextRole,
        };
      }

      return {
        ...prev,
        [name]: value,
      };
    });
  };

  const handleCreatePerson = async (event: React.FormEvent) => {
    event.preventDefault();
    if (newPersonForm.firstName.trim().length === 0 || newPersonForm.lastName.trim().length === 0) {
      setNewPersonError('Ad ve soyad zorunludur.');
      return;
    }
    setNewPersonError(null);

    const payload: PersonnelRequestPayload = {
      fullName: `${newPersonForm.firstName.trim()} ${newPersonForm.lastName.trim()}`.trim(),
      department: newPersonForm.department,
      role: newPersonForm.role,
      teamOrProject: newPersonForm.role,
      employmentStatus: newPersonForm.employmentStatus ?? 'Active',
    };

    try {
      setIsCreating(true);
      const created = await createPersonnel(payload);
      await reload();
      setSelectedPersonnel([created.personnelId]);
      setNewModalOpen(false);
      navigate(`/personnel/profile/${created.personnelId}`);
    } catch (error: unknown) {
      console.error('create personnel failed', error);
      setNewPersonError('Personel kaydedilemedi. Lutfen tekrar deneyin.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleCsvButtonClick = () => {
    setImportError(null);
    setImportMessage(null);
    fileInputRef.current?.click();
  };

  const parseCsv = (text: string): PersonnelCsvRecord[] => {
    const lines = text.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.length > 0);
    if (lines.length <= 1) {
      throw new Error('CSV dosyasi bos veya veri icermiyor.');
    }

    const header = lines[0].split(';').map((part) => part.trim().toLowerCase());
    const expected = ['firstname', 'lastname', 'department', 'role', 'employmentstatus'];

    if (expected.some((column, index) => header[index] !== column)) {
      throw new Error('CSV basliklari beklenen formatta degil.');
    }

    return lines.slice(1).map((line, lineIndex) => {
      const parts = line.split(';');
      if (parts.length < 5) {
        throw new Error(`Satir ${lineIndex + 2} eksik veri iceriyor.`);
      }

      return {
        firstName: parts[0].trim(),
        lastName: parts[1].trim(),
        department: parts[2].trim(),
        role: parts[3].trim(),
        employmentStatus: (parts[4].trim() as PersonnelEmploymentStatus) || 'Active',
      };
    });
  };

  const normalizeDepartment = (value: string): 'Kurulum' | 'Montaj' => {
    const normalized = value.toLowerCase();
    if (normalized === 'montaj') {
      return 'Montaj';
    }
    if (normalized === 'kurulum') {
      return 'Kurulum';
    }
    throw new Error(`Bilinmeyen departman: ${value}`);
  };

  const normalizeRole = (department: 'Kurulum' | 'Montaj', value: string) => {
    let normalized: string;
    try {
      normalized = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    } catch {
      normalized = value.toLowerCase();
    }

    if (department === 'Montaj') {
      if (normalized === 'mekanik operatoru') {
        return 'Mekanik Operatoru';
      }
      if (normalized === 'montaj muhendisi') {
        return 'Montaj Muhendisi';
      }
      throw new Error(`Montaj departmani icin tanimsiz rol: ${value}`);
    }

    if (normalized === 'akiskan operatoru') {
      return 'Akiskan Operatoru';
    }
    if (normalized === 'elektrik operatoru') {
      return 'Elektrik Operatoru';
    }
    if (normalized === 'kurulum muhendisi') {
      return 'Kurulum Muhendisi';
    }
    throw new Error(`Kurulum departmani icin tanimsiz rol: ${value}`);
  };

  const normalizeEmploymentStatus = (value: string): PersonnelEmploymentStatus => {
    const normalized = value.toLowerCase();
    if (normalized === 'inactive' || normalized === 'pasif') {
      return 'Inactive';
    }
    return 'Active';
  };

  const handleCsvFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setImportError(null);
    setImportMessage(null);

    try {
      setIsImporting(true);
      const buffer = await file.arrayBuffer();

      const decode = (encoding: string) => {
        const decoder = new TextDecoder(encoding, { fatal: false });
        return decoder.decode(buffer);
      };

      let text = decode('utf-8');
      if (text.includes('\uFFFD')) {
        try {
          text = decode('windows-1254');
        } catch {
          try {
            text = decode('iso-8859-9');
          } catch {
            // keep utf-8 decoded content
          }
        }
      }

      const records = parseCsv(text);
      const payloads: PersonnelRequestPayload[] = records.map((record, index) => {
        if (!record.firstName || !record.lastName) {
          throw new Error(`Satir ${index + 2}: Ad ve soyad alanlari zorunludur.`);
        }

        const department = normalizeDepartment(record.department);
        const role = normalizeRole(department, record.role);
        const employmentStatus = normalizeEmploymentStatus(record.employmentStatus);

        return {
          fullName: `${record.firstName.trim()} ${record.lastName.trim()}`.trim(),
          department,
          role,
          teamOrProject: role,
          employmentStatus,
        };
      });

      const created = await bulkCreatePersonnel(payloads);
      await reload();

      if (created.length > 0) {
        setSelectedPersonnel(created.map((person) => person.personnelId));
      }

      setImportMessage(`${created.length} personel eklendi.`);
      setImportError(null);
    } catch (err: unknown) {
      console.error('CSV import failed', err);
      setImportMessage(null);
      setImportError(
        err instanceof Error ? err.message : 'CSV import islemi basarisiz oldu.',
      );
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const confirmDelete = (personnelId: number, fullName: string) => {
    setDeleteTargetId(personnelId);
    setDeleteTargetName(fullName);
  };

  const cancelDelete = () => {
    if (isDeleting) {
      return;
    }
    setDeleteTargetId(null);
    setDeleteTargetName('');
  };

  const handleDelete = async () => {
    if (!deleteTargetId) {
      return;
    }

    try {
      setIsDeleting(true);
      await deletePersonnel(deleteTargetId);
      setDeleteTargetId(null);
      setDeleteTargetName('');
      await reload();
    } catch (err: unknown) {
      console.error('Personnel delete failed', err);
      setImportError('Personel silinemedi. Kaydin bagimli verileri olabilir.');
    } finally {
      setIsDeleting(false);
    }
  };

  const departments = useMemo(() => {
    if (!personnelList) {
      return [];
    }
    return Array.from(
      new Set(
        personnelList
          .map((item) => item.department)
          .filter((value): value is string => Boolean(value)),
      ),
    ).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [personnelList]);

  const totalPersonnel = personnelList?.length ?? 0;

  const handleRowClick = (personnelId: number) => {
    setSelectedPersonnel([personnelId]);
    navigate(`/personnel/profile/${personnelId}`);
  };

  const exportToCsv = () => {
    if (!personnelList || personnelList.length === 0) {
      return;
    }
    const headers = [
      'Personel',
      'Departman',
      'Rol',
      'Aktif Proje',
      'Lokasyon',
    ];
    const rows = personnelList.map((person) => [
      person.fullName,
      person.department ?? '',
      person.role ?? '',
      person.currentProject ?? person.latestAssignment?.projectName ?? '',
      person.primaryLocation ?? '',
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'personel_listesi.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="personnel-list-view">
      <PersonnelFilterBar
        departments={departments}
        compact
        showDateRange={false}
        showStatusPicker={false}
      />

      <div className="list-toolbar">
        <div className="list-counters">
          <div className="counter-card">
            <span className="counter-label">Toplam Personel</span>
            <strong className="counter-value">{totalPersonnel}</strong>
          </div>
        </div>
        <div className="list-actions">
          <button
            type="button"
            className="calendar-secondary-button"
            onClick={() => void reload()}
          >
            Yenile
          </button>
          <button
            type="button"
            className="calendar-primary-button"
            onClick={exportToCsv}
            disabled={!personnelList || personnelList.length === 0}
          >
            CSV indir
          </button>
          {user?.role?.toLowerCase() === 'admin' && (
            <>
              <button
                type="button"
                className="calendar-secondary-button"
                onClick={handleCsvButtonClick}
                disabled={isImporting}
              >
                CSV'den Yukle
              </button>
              <button
                type="button"
                className="calendar-primary-button"
                onClick={openNewModal}
              >
                Yeni Personel
              </button>
            </>
          )}
        </div>
      </div>

      {user?.role?.toLowerCase() === 'admin' && (
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          style={{ display: 'none' }}
          onChange={handleCsvFileChange}
        />
      )}

      {importMessage && (
        <div className="calendar-status-message" role="status">
          {importMessage}
        </div>
      )}
      {importError && (
        <div className="calendar-status-message error" role="alert">
          {importError}
        </div>
      )}

      {isLoading && (
        <div className="calendar-status-message">Liste yukleniyor...</div>
      )}

      {error && (
        <div className="calendar-status-message error">{error}</div>
      )}

      {!isLoading && personnelList && personnelList.length === 0 && (
        <div className="calendar-status-message">Kriterlere uygun personel bulunamadi.</div>
      )}

      {!isLoading && personnelList && personnelList.length > 0 && (
        <div className="personnel-list-table-wrapper">
          <table className="personnel-list-table">
            <thead>
              <tr>
                <th>Personel</th>
                <th>Departman</th>
                <th>Rol</th>
                <th>Aktif Proje</th>
                <th>Lokasyon</th>
                {user?.role?.toLowerCase() === 'admin' && <th />}
              </tr>
            </thead>
            <tbody>
              {personnelList.map((person) => (
                <tr
                  key={person.personnelId}
                  onClick={() => handleRowClick(person.personnelId)}
                  role="button"
                  tabIndex={0}
                >
                  <td>
                    <div className="person-name">{person.fullName}</div>
                    <div className="person-meta-secondary">
                      {person.teamOrProject ?? ''}
                    </div>
                  </td>
                  <td>{person.department ?? '-'}</td>
                  <td>{person.role ?? '-'}</td>
                  <td>{person.currentProject ?? person.latestAssignment?.projectName ?? '-'}</td>
                  <td>{person.primaryLocation ?? '-'}</td>
                  {user?.role?.toLowerCase() === 'admin' && (
                    <td className="personnel-actions-cell">
                      <button
                        type="button"
                        className="personnel-delete-button"
                        onClick={(event) => {
                          event.stopPropagation();
                          confirmDelete(person.personnelId, person.fullName);
                        }}
                      >
                        X
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={isNewModalOpen}
        onClose={closeNewModal}
        title="Yeni Personel"
      >
        <form className="status-form" onSubmit={handleCreatePerson}>
          <div className="form-row">
            <label htmlFor="firstName">Ad</label>
            <input
              id="firstName"
              type="text"
              name="firstName"
              value={newPersonForm.firstName}
              onChange={handleNewPersonChange}
              required
            />
          </div>

          <div className="form-row">
            <label htmlFor="lastName">Soyad</label>
            <input
              id="lastName"
              type="text"
              name="lastName"
              value={newPersonForm.lastName}
              onChange={handleNewPersonChange}
              required
            />
          </div>

          <div className="form-row">
            <label htmlFor="department">Departman</label>
            <select
              id="department"
              name="department"
              value={newPersonForm.department}
              onChange={handleNewPersonChange}
            >
              <option value="Kurulum">Kurulum</option>
              <option value="Montaj">Montaj</option>
            </select>
          </div>

          <div className="form-row">
            <label htmlFor="role">Rol</label>
            <select
              id="role"
              name="role"
              value={newPersonForm.role}
              onChange={handleNewPersonChange}
            >
              {roleOptions.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <label htmlFor="employmentStatus">Calisma Durumu</label>
            <select
              id="employmentStatus"
              name="employmentStatus"
              value={newPersonForm.employmentStatus ?? 'Active'}
              onChange={handleNewPersonChange}
            >
              <option value="Active">Aktif</option>
              <option value="Inactive">Pasif</option>
            </select>
          </div>

          {newPersonError && <div className="form-error">{newPersonError}</div>}

          <div className="form-actions">
            <button
              type="button"
              className="calendar-secondary-button"
              onClick={closeNewModal}
              disabled={isCreating}
            >
              Iptal
            </button>
            <button
              type="submit"
              className="calendar-primary-button"
              disabled={isCreating}
            >
              {isCreating ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={deleteTargetId !== null}
        onClose={cancelDelete}
        title="Silme Onayi"
      >
        <div className="delete-confirmation">
          <p>
            <strong>{deleteTargetName}</strong>
            {' '}
            kaydini silmek istediginize emin misiniz?
          </p>
          <p className="warning">
            Bu islem geri alinamaz.
          </p>
          <div className="form-actions">
            <button
              type="button"
              className="calendar-secondary-button"
              onClick={cancelDelete}
              disabled={isDeleting}
            >
              Vazgec
            </button>
            <button
              type="button"
              className="calendar-danger-button"
              onClick={() => void handleDelete()}
              disabled={isDeleting}
            >
              {isDeleting ? 'Siliniyor...' : 'Sil'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default PersonnelListView;









