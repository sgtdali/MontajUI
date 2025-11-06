import React, {
  useCallback,
  useMemo,
  useState,
} from 'react';
import { useAuth } from '../../context/AuthContext';
import { usePersonnelFilters } from '../../context/PersonnelFiltersContext';
import {
  PERSONNEL_STATUS_COLORS,
  PERSONNEL_STATUS_LABELS,
  type PersonnelStatusType,
  type PersonnelSummary,
  PERSONNEL_STATUS_OPTIONS,
} from '../../types/personnel';
import Modal from '../Modal';
import PersonnelFilterBar from './PersonnelFilterBar';
import {
  bulkUpsertDailyStatuses,
  createDailyStatus,
  deleteDailyStatus,
  updateDailyStatus,
} from '../../api/personnel';
import {
  useDailyStatuses,
  usePersonnelList,
} from '../../hooks/usePersonnelData';

type ActiveCellState = {
  date: string;
  personnel: PersonnelSummary;
  statusId?: number;
  statusType?: PersonnelStatusType;
  projectCode?: string | null;
  projectName?: string | null;
  location?: string | null;
  note?: string | null;
};

type BulkFormState = {
  startDate: string;
  endDate: string;
  statusType: PersonnelStatusType;
  projectCode: string;
  projectName: string;
  location: string;
  note: string;
};

type StatusFormState = {
  statusType: PersonnelStatusType;
  projectCode: string;
  projectName: string;
  location: string;
  note: string;
};

const STATUS_CODES: Record<PersonnelStatusType, string> = {
  Normal: '',
  AnnualLeave: 'Y',
  ExcuseLeave: 'M',
  SickLeave: 'H',
  AdministrativeLeave: 'I',
  Assignment: 'G',
  Training: 'E',
  OffDay: 'O',
};

const toISODate = (date: Date) => {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy.toISOString().slice(0, 10);
};

const buildDateRange = (startDate?: string, endDate?: string) => {
  if (!startDate || !endDate) {
    return [];
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return [];
  }

  const days: Array<{ key: string; label: string; weekday: string }> = [];
  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);

  while (cursor <= end) {
    const key = toISODate(cursor);
    days.push({
      key,
      label: cursor.getDate().toString().padStart(2, '0'),
      weekday: cursor.toLocaleDateString('tr-TR', { weekday: 'short' }),
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return days;
};

const PersonnelCalendarView: React.FC = () => {
  const { user } = useAuth();
  const {
    filters,
    setSelectedPersonnel,
  } = usePersonnelFilters();

  const personnelQuery = useMemo(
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
    isLoading: isPersonnelLoading,
    error: personnelError,
    reload: reloadPersonnel,
  } = usePersonnelList(personnelQuery);

  const personnelIds = useMemo(
    () => (personnelList ?? []).map((item) => item.personnelId),
    [personnelList],
  );

  const statusQuery = useMemo(() => {
    if (!filters.startDate || !filters.endDate || personnelIds.length === 0) {
      return null;
    }
    return {
      startDate: filters.startDate,
      endDate: filters.endDate,
      department: filters.department,
      project: filters.project,
      location: filters.location,
      search: filters.search,
      statusTypes: filters.statusTypes.length > 0 ? filters.statusTypes : undefined,
      personnelIds,
    };
  }, [
    filters.department,
    filters.endDate,
    filters.location,
    filters.project,
    filters.search,
    filters.startDate,
    filters.statusTypes,
    personnelIds,
  ]);

  const {
    data: statusData,
    isLoading: isStatusLoading,
    error: statusesError,
    reload: reloadStatuses,
  } = useDailyStatuses(statusQuery);

  const days = useMemo(
    () => buildDateRange(filters.startDate, filters.endDate),
    [filters.startDate, filters.endDate],
  );

  const statusMatrix = useMemo(() => {
    const matrix = new Map<number, Map<string, typeof statusData[number]>>();
    if (!statusData) {
      return matrix;
    }
    statusData.forEach((record) => {
      const personMap = matrix.get(record.personnelId) ?? new Map<string, typeof record>();
      personMap.set(record.date, record);
      matrix.set(record.personnelId, personMap);
    });
    return matrix;
  }, [statusData]);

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

  const [bulkForm, setBulkForm] = useState<BulkFormState>({
    startDate: filters.startDate ? filters.startDate.slice(0, 10) : '',
    endDate: filters.endDate ? filters.endDate.slice(0, 10) : '',
    statusType: 'Assignment',
    projectCode: '',
    projectName: '',
    location: '',
    note: '',
  });

  const [statusForm, setStatusForm] = useState<StatusFormState>({
    statusType: 'Assignment',
    projectCode: '',
    projectName: '',
    location: '',
    note: '',
  });

  const [isBulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [isBulkSubmitting, setIsBulkSubmitting] = useState(false);
  const [activeCell, setActiveCell] = useState<ActiveCellState | null>(null);
  const [statusModalError, setStatusModalError] = useState<string | null>(null);
  const [isStatusSubmitting, setIsStatusSubmitting] = useState(false);

  const openBulkModal = useCallback(() => {
    const defaultStart = filters.startDate ? filters.startDate.slice(0, 10) : '';
    const defaultEnd = filters.endDate ? filters.endDate.slice(0, 10) : '';
    setBulkError(null);
    setBulkModalOpen(true);
    setBulkForm({
      startDate: defaultStart,
      endDate: defaultEnd,
      statusType: 'Assignment',
      projectCode: '',
      projectName: '',
      location: '',
      note: '',
    });
  }, [filters.endDate, filters.startDate]);

  const closeBulkModal = () => {
    setBulkModalOpen(false);
  };

  const handleBulkChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setBulkForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleBulkSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!bulkForm.startDate || !bulkForm.endDate) {
      setBulkError('Lutfen tarih araligini belirtin.');
      return;
    }
    if (filters.selectedPersonnelIds.length === 0) {
      setBulkError('En az bir personel secmelisiniz.');
      return;
    }
    setBulkError(null);
    try {
      setIsBulkSubmitting(true);
      await bulkUpsertDailyStatuses({
        personnelIds: filters.selectedPersonnelIds,
        startDate: bulkForm.startDate,
        endDate: bulkForm.endDate,
        statusType: bulkForm.statusType,
        projectCode: bulkForm.projectCode || undefined,
        projectName: bulkForm.projectName || undefined,
        location: bulkForm.location || undefined,
        note: bulkForm.note || undefined,
        actor: user?.username ?? undefined,
      });
      await Promise.all([reloadStatuses(), reloadPersonnel()]);
      setBulkModalOpen(false);
    } catch (error: unknown) {
      console.error('Bulk status update failed', error);
      setBulkError('Toplu kayit yapilamadi. Lutfen tekrar deneyin.');
    } finally {
      setIsBulkSubmitting(false);
    }
  };

  const openStatusModal = (personnel: PersonnelSummary, date: string) => {
    const existing = statusMatrix.get(personnel.personnelId)?.get(date);
    setStatusModalError(null);
    setActiveCell({
      date,
      personnel,
      statusId: existing?.dailyStatusId,
      statusType: existing?.statusType,
      projectCode: existing?.projectCode,
      projectName: existing?.projectName,
      location: existing?.location,
      note: existing?.note,
    });
    setStatusForm({
      statusType: existing?.statusType ?? 'Assignment',
      projectCode: existing?.projectCode ?? '',
      projectName: existing?.projectName ?? '',
      location: existing?.location ?? '',
      note: existing?.note ?? '',
    });
  };

  const closeStatusModal = () => {
    setActiveCell(null);
    setStatusModalError(null);
  };

  const handleStatusFormChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setStatusForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleStatusSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeCell) {
      return;
    }
    try {
      setIsStatusSubmitting(true);
      setStatusModalError(null);
      if (activeCell.statusId) {
        await updateDailyStatus(activeCell.statusId, {
          personnelId: activeCell.personnel.personnelId,
          date: activeCell.date,
          statusType: statusForm.statusType,
          projectCode: statusForm.projectCode || undefined,
          projectName: statusForm.projectName || undefined,
          location: statusForm.location || undefined,
          note: statusForm.note || undefined,
          actor: user?.username ?? undefined,
        });
      } else {
        await createDailyStatus({
          personnelId: activeCell.personnel.personnelId,
          date: activeCell.date,
          statusType: statusForm.statusType,
          projectCode: statusForm.projectCode || undefined,
          projectName: statusForm.projectName || undefined,
          location: statusForm.location || undefined,
          note: statusForm.note || undefined,
          actor: user?.username ?? undefined,
        });
      }
      await Promise.all([reloadStatuses(), reloadPersonnel()]);
      setActiveCell(null);
    } catch (error: unknown) {
      console.error('Status save failed', error);
      setStatusModalError('Kayit kaydedilemedi.');
    } finally {
      setIsStatusSubmitting(false);
    }
  };

  const handleStatusDelete = async () => {
    if (!activeCell?.statusId) {
      return;
    }
    try {
      setIsStatusSubmitting(true);
      await deleteDailyStatus(activeCell.statusId);
      await Promise.all([reloadStatuses(), reloadPersonnel()]);
      setActiveCell(null);
    } catch (error: unknown) {
      console.error('Status delete failed', error);
      setStatusModalError('Kayit silinemedi.');
    } finally {
      setIsStatusSubmitting(false);
    }
  };

  const toggleRowSelection = (personnelId: number, checked: boolean) => {
    const nextIds = checked
      ? Array.from(new Set([...filters.selectedPersonnelIds, personnelId]))
      : filters.selectedPersonnelIds.filter((id) => id !== personnelId);
    setSelectedPersonnel(nextIds);
  };

  const toggleSelectAll = () => {
    if (!personnelList?.length) {
      return;
    }
    if (filters.selectedPersonnelIds.length === personnelList.length) {
      setSelectedPersonnel([]);
    } else {
      setSelectedPersonnel(personnelList.map((item) => item.personnelId));
    }
  };

  const renderCell = (personnel: PersonnelSummary, dayKey: string) => {
    const status = statusMatrix.get(personnel.personnelId)?.get(dayKey);
    const type = status?.statusType ?? 'Normal';
    const color = PERSONNEL_STATUS_COLORS[type];
    const code = STATUS_CODES[type] ?? '';
    const title = status
      ? `${PERSONNEL_STATUS_LABELS[type]}${status.projectName ? ` · ${status.projectName}` : ''}${
        status.location ? ` · ${status.location}` : ''
      }`
      : PERSONNEL_STATUS_LABELS.Normal;

    return (
      <td
        key={dayKey}
        className={`calendar-cell status-${type}`}
        style={{ backgroundColor: color }}
        title={title}
        onClick={() => openStatusModal(personnel, dayKey)}
        role="gridcell"
      >
        <span>{code}</span>
      </td>
    );
  };

  const renderRowTotals = (personnel: PersonnelSummary) => {
    const personStatuses = statusMatrix.get(personnel.personnelId);
    if (!personStatuses) {
      return (
        <td className="calendar-total-cell">
          0
        </td>
      );
    }
    const nonNormalCount = Array.from(personStatuses.values()).filter(
      (record) => record.statusType !== 'Normal',
    ).length;
    return (
      <td className="calendar-total-cell">
        {nonNormalCount}
      </td>
    );
  };

  const anyLoading = isPersonnelLoading || isStatusLoading;
  const errorMessage = personnelError ?? statusesError ?? null;
  const projectOptions = useMemo(() => {
    if (!statusData) {
      return [];
    }
    return Array.from(
      new Set(
        statusData
          .map((record) => record.projectName || record.projectCode)
          .filter((value): value is string => Boolean(value)),
      ),
    ).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [statusData]);

  const locationOptions = useMemo(() => {
    if (!statusData) {
      return [];
    }
    return Array.from(
      new Set(
        statusData
          .map((record) => record.location)
          .filter((value): value is string => Boolean(value)),
      ),
    ).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [statusData]);

  return (
    <div className="personnel-calendar-view">
      <PersonnelFilterBar
        departments={departments}
        showProjectField
        showLocationField
        projectOptions={projectOptions}
        locationOptions={locationOptions}
      />

      <div className="calendar-toolbar">
        <div className="calendar-toolbar-left">
          <button
            type="button"
            onClick={toggleSelectAll}
            className="calendar-secondary-button"
          >
            {filters.selectedPersonnelIds.length === (personnelList?.length ?? 0)
              ? 'Secimleri Temizle'
              : 'Tumunu Sec'}
          </button>
          <button
            type="button"
            onClick={() => void reloadStatuses()}
            className="calendar-secondary-button"
          >
            Yenile
          </button>
        </div>
        <div className="calendar-toolbar-right">
          <button
            type="button"
            className="calendar-primary-button"
            onClick={openBulkModal}
            disabled={filters.selectedPersonnelIds.length === 0}
          >
            Toplu Kayit
          </button>
        </div>
      </div>

      <div className="status-legend">
        {PERSONNEL_STATUS_OPTIONS.map((option) => (
          <div key={option.value} className="legend-item">
            <span
              className="legend-color"
              style={{ backgroundColor: PERSONNEL_STATUS_COLORS[option.value] }}
            />
            <span>{PERSONNEL_STATUS_LABELS[option.value]}</span>
          </div>
        ))}
      </div>

      {anyLoading && (
        <div className="calendar-status-message">Veriler yukleniyor...</div>
      )}

      {errorMessage && (
        <div className="calendar-status-message error">{errorMessage}</div>
      )}

      {!anyLoading && personnelList && personnelList.length === 0 && (
        <div className="calendar-status-message">Gosterilecek personel bulunamadi.</div>
      )}

      {!anyLoading && personnelList && personnelList.length > 0 && (
        <div className="calendar-grid-wrapper">
          <table className="personnel-calendar-table" role="grid">
            <thead>
              <tr>
                <th className="sticky-col">
                  <input
                    type="checkbox"
                    checked={
                      personnelList.length > 0 &&
                      filters.selectedPersonnelIds.length === personnelList.length
                    }
                    onChange={toggleSelectAll}
                    aria-label="Tum personelleri sec"
                  />
                </th>
                <th className="sticky-col">Personel</th>
                {days.map((day) => (
                  <th key={day.key}>
                    <span className="day-number">{day.label}</span>
                    <span className="day-weekday">{day.weekday}</span>
                  </th>
                ))}
                <th className="total-column">Toplam</th>
              </tr>
            </thead>
            <tbody>
              {personnelList.map((personnel) => (
                <tr key={personnel.personnelId}>
                  <td className="sticky-col">
                    <input
                      type="checkbox"
                      checked={filters.selectedPersonnelIds.includes(personnel.personnelId)}
                      onChange={(event) => toggleRowSelection(personnel.personnelId, event.target.checked)}
                      aria-label={`${personnel.fullName} sec`}
                    />
                  </td>
                  <td className="sticky-col person-meta">
                    <div className="person-name">{personnel.fullName}</div>
                    <div className="person-meta-secondary">
                      <span>{personnel.department ?? 'Departman Yok'}</span>
                      {personnel.latestAssignment?.projectName && (
                        <span>{personnel.latestAssignment.projectName}</span>
                      )}
                    </div>
                  </td>
                  {days.map((day) => renderCell(personnel, day.key))}
                  {renderRowTotals(personnel)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={isBulkModalOpen} onClose={closeBulkModal} title="Toplu Durum Kaydi">
        <form className="bulk-status-form" onSubmit={handleBulkSubmit}>
          <div className="form-row">
            <label>
              Baslangic Tarihi
              <input
                type="date"
                name="startDate"
                value={bulkForm.startDate}
                onChange={handleBulkChange}
                required
              />
            </label>
            <label>
              Bitis Tarihi
              <input
                type="date"
                name="endDate"
                value={bulkForm.endDate}
                onChange={handleBulkChange}
                required
              />
            </label>
          </div>

          <div className="form-row">
            <label>
              Durum
              <select
                name="statusType"
                value={bulkForm.statusType}
                onChange={handleBulkChange}
              >
                {PERSONNEL_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {PERSONNEL_STATUS_LABELS[option.value]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-row">
            <label>
              Proje Kodu
              <input
                type="text"
                name="projectCode"
                value={bulkForm.projectCode}
                onChange={handleBulkChange}
              />
            </label>
            <label>
              Proje Adi
              <input
                type="text"
                name="projectName"
                value={bulkForm.projectName}
                onChange={handleBulkChange}
              />
            </label>
          </div>

          <div className="form-row">
            <label>
              Lokasyon
              <input
                type="text"
                name="location"
                value={bulkForm.location}
                onChange={handleBulkChange}
              />
            </label>
          </div>

          <div className="form-row">
            <label>
              Not
              <textarea
                name="note"
                value={bulkForm.note}
                onChange={handleBulkChange}
                rows={3}
              />
            </label>
          </div>

          {bulkError && <div className="form-error">{bulkError}</div>}

          <div className="form-actions">
            <button type="button" className="calendar-secondary-button" onClick={closeBulkModal}>
              Vazgec
            </button>
            <button type="submit" className="calendar-primary-button" disabled={isBulkSubmitting}>
              {isBulkSubmitting ? 'Kaydediliyor...' : 'Uygula'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(activeCell)}
        onClose={closeStatusModal}
        title={
          activeCell
            ? `${activeCell.personnel.fullName} · ${activeCell.date}`
            : 'Durum Kaydi'
        }
      >
        {activeCell && (
          <form className="status-form" onSubmit={handleStatusSubmit}>
            <div className="form-row">
              <label>
                Durum
                <select
                  name="statusType"
                  value={statusForm.statusType}
                  onChange={handleStatusFormChange}
                >
                  {PERSONNEL_STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {PERSONNEL_STATUS_LABELS[option.value]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="form-row">
              <label>
                Proje Kodu
                <input
                  type="text"
                  name="projectCode"
                  value={statusForm.projectCode}
                  onChange={handleStatusFormChange}
                  placeholder="Opsiyonel"
                />
              </label>
              <label>
                Proje Adi
                <input
                  type="text"
                  name="projectName"
                  value={statusForm.projectName}
                  onChange={handleStatusFormChange}
                  placeholder="Opsiyonel"
                />
              </label>
            </div>

            <div className="form-row">
              <label>
                Lokasyon
                <input
                  type="text"
                  name="location"
                  value={statusForm.location}
                  onChange={handleStatusFormChange}
                  placeholder="Opsiyonel"
                />
              </label>
            </div>

            <div className="form-row">
              <label>
                Not
                <textarea
                  name="note"
                  value={statusForm.note}
                  onChange={handleStatusFormChange}
                  rows={3}
                />
              </label>
            </div>

            {statusModalError && <div className="form-error">{statusModalError}</div>}

            <div className="form-actions">
              <button
                type="button"
                className="calendar-secondary-button"
                onClick={closeStatusModal}
              >
                Iptal
              </button>
              {activeCell.statusId && (
                <button
                  type="button"
                  className="calendar-danger-button"
                  onClick={handleStatusDelete}
                  disabled={isStatusSubmitting}
                >
                  Sil
                </button>
              )}
              <button
                type="submit"
                className="calendar-primary-button"
                disabled={isStatusSubmitting}
              >
                {isStatusSubmitting ? 'Kaydediliyor...' : 'Kaydet'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default PersonnelCalendarView;
