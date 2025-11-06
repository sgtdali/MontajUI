import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePersonnelFilters } from '../../context/PersonnelFiltersContext';
import PersonnelFilterBar from './PersonnelFilterBar';
import { usePersonnelList } from '../../hooks/usePersonnelData';
import Modal from '../Modal';
import { createPersonnel } from '../../api/personnel';
import type { PersonnelRequestPayload, PersonnelEmploymentStatus } from '../../types/personnel';

type NewPersonFormState = {
  firstName: string;
  lastName: string;
  department: 'Kurulum' | 'Montaj';
  team: 'Akiskan' | 'Elektrik' | 'Mekanik';
  employmentStatus: PersonnelEmploymentStatus;
};

const PersonnelListView: React.FC = () => {
  const { filters, setSelectedPersonnel } = usePersonnelFilters();
  const navigate = useNavigate();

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
  const [newPersonForm, setNewPersonForm] = useState<NewPersonFormState>({
    firstName: '',
    lastName: '',
    department: 'Kurulum',
    team: 'Akiskan',
    employmentStatus: 'Active',
  });
  const teamOptions = useMemo(
    () => (newPersonForm.department === 'Montaj' ? ['Mekanik'] : ['Akiskan', 'Elektrik']),
    [newPersonForm.department],
  );

  const openNewModal = () => {
    setNewPersonError(null);
    setNewPersonForm({
      firstName: '',
      lastName: '',
      department: 'Kurulum',
      team: 'Akiskan',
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
        const nextTeam = nextDepartment === 'Montaj' ? 'Mekanik' : 'Akiskan';
        return {
          ...prev,
          department: nextDepartment,
          team: nextTeam,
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
      teamOrProject: newPersonForm.team,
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

  const summary = useMemo(() => {
    if (!personnelList || personnelList.length === 0) {
      return {
        totalPersonnel: 0,
        totalAnnualLeave: 0,
        totalAssignments: 0,
        totalAvailable: 0,
      };
    }
    return personnelList.reduce(
      (acc, person) => {
        acc.totalPersonnel += 1;
        acc.totalAnnualLeave += person.metrics?.annualLeaveDays ?? 0;
        acc.totalAssignments += person.metrics?.assignmentDays ?? 0;
        acc.totalAvailable += person.metrics?.availableDays ?? 0;
        return acc;
      },
      {
        totalPersonnel: 0,
        totalAnnualLeave: 0,
        totalAssignments: 0,
        totalAvailable: 0,
      },
    );
  }, [personnelList]);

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
      'Toplam Yillik Izin',
      'Toplam Gorevlendirme',
      'Uygun Gun',
      'Aktif Proje',
      'Lokasyon',
    ];
    const rows = personnelList.map((person) => [
      person.fullName,
      person.department ?? '',
      person.role ?? '',
      String(person.metrics?.annualLeaveDays ?? 0),
      String(person.metrics?.assignmentDays ?? 0),
      String(person.metrics?.availableDays ?? 0),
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
      <PersonnelFilterBar departments={departments} compact />

      <div className="list-toolbar">
        <div className="list-counters">
          <div className="counter-card">
            <span className="counter-label">Toplam Personel</span>
            <strong className="counter-value">{summary.totalPersonnel}</strong>
          </div>
          <div className="counter-card">
            <span className="counter-label">Yillik Izin Gunu</span>
            <strong className="counter-value">{summary.totalAnnualLeave}</strong>
          </div>
          <div className="counter-card">
            <span className="counter-label">Gorevlendirme Gunleri</span>
            <strong className="counter-value">{summary.totalAssignments}</strong>
          </div>
          <div className="counter-card">
            <span className="counter-label">Uygun Gunler</span>
            <strong className="counter-value">{summary.totalAvailable}</strong>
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
          <button
            type="button"
            className="calendar-primary-button"
            onClick={openNewModal}
          >
            Yeni Personel
          </button>
        </div>
      </div>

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
                <th>Yillik Izin</th>
                <th>Gorevlendirme</th>
                <th>Uygun Gun</th>
                <th>Aktif Proje</th>
                <th>Lokasyon</th>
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
                  <td>{person.metrics?.annualLeaveDays ?? 0}</td>
                  <td>{person.metrics?.assignmentDays ?? 0}</td>
                  <td>{person.metrics?.availableDays ?? 0}</td>
                  <td>{person.currentProject ?? person.latestAssignment?.projectName ?? '-'}</td>
                  <td>{person.primaryLocation ?? '-'}</td>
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
            <label htmlFor="team">Ekip</label>
            <select
              id="team"
              name="team"
              value={newPersonForm.team}
              onChange={handleNewPersonChange}
              disabled={teamOptions.length === 1}
            >
              {teamOptions.map((team) => (
                <option key={team} value={team}>
                  {team}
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
    </div>
  );
};

export default PersonnelListView;



