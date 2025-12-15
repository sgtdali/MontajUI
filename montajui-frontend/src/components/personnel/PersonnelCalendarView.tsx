import React, {
  useMemo,
  useState,
} from 'react';
import { useAuth } from '../../context/AuthContext';
import { usePersonnelFilters } from '../../context/PersonnelFiltersContext';
import { CSVLink } from 'react-csv';
import {
  PERSONNEL_STATUS_COLORS,
  PERSONNEL_STATUS_LABELS,
  type PersonnelStatusType,
  type PersonnelSummary,
  PERSONNEL_STATUS_OPTIONS,
  type DailyStatusRecord,
} from '../../types/personnel';
import Modal from '../Modal';
import PersonnelFilterBar from './PersonnelFilterBar';
import {
  bulkUpsertDailyStatuses,
  deleteDailyStatus,
} from '../../api/personnel';
import {
  useDailyStatuses,
  usePersonnelList,
} from '../../hooks/usePersonnelData';
import { Card, CardContent } from '../ui/card';
type BulkFormState = {
  startDate: string;
  endDate: string;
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
};

type ProjectAssignmentOption = {
  code: string;
  projectName: string;
  locations: string[];
};

const PROJECT_ASSIGNMENT_OPTIONS: ProjectAssignmentOption[] = [
  {
    code: 'HF901',
    projectName: 'Hot Forming Line',
    locations: ['Türkiye', 'Suudi Arabistan'],
  },
  {
    code: 'HF902',
    projectName: 'Hot Forming Line',
    locations: ['Türkiye', 'Suudi Arabistan'],
  },
  {
    code: 'HF903',
    projectName: 'Hot Forming Line',
    locations: ['Türkiye', 'Bangladeş'],
  },
  {
    code: 'HF905',
    projectName: 'Hot Forming Line',
    locations: ['Türkiye', 'ABD'],
  },
  {
    code: 'HF906',
    projectName: 'Hot Forming Line',
    locations: ['Türkiye', 'ABD'],
  },
  {
    code: 'HF907',
    projectName: 'Hot Forming Line',
    locations: ['Türkiye', 'ABD'],
  },
  {
    code: 'HF905/906BC',
    projectName: 'Hot Forming Line',
    locations: ['Türkiye', 'ABD'],
  },
  {
    code: 'REF401',
    projectName: 'Radial Eccentric Forging Machine',
    locations: ['Türkiye', 'Suudi Arabistan'],
  },
];

const toISODate = (date: Date) => {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  const year = copy.getFullYear();
  const month = (copy.getMonth() + 1).toString().padStart(2, '0');
  const day = copy.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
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

const enumerateDateKeys = (startDate: string, endDate: string) => {
  const keys: string[] = [];
  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return keys;
  }
  const cursor = new Date(start);
  while (cursor <= end) {
    keys.push(toISODate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return keys;
};
const PersonnelCalendarView: React.FC = () => {
  const { user } = useAuth();
  const { filters } = usePersonnelFilters();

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
    const matrix = new Map<number, Map<string, DailyStatusRecord>>();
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

  const [personBulkForm, setPersonBulkForm] = useState<BulkFormState>({
    startDate: filters.startDate ? filters.startDate.slice(0, 10) : '',
    endDate: filters.endDate ? filters.endDate.slice(0, 10) : '',
    statusType: 'Assignment',
    projectCode: '',
    projectName: '',
    location: '',
    note: '',
  });
  const [personBulkTarget, setPersonBulkTarget] = useState<PersonnelSummary | null>(null);
  const [isPersonBulkSubmitting, setIsPersonBulkSubmitting] = useState(false);
  const [personBulkError, setPersonBulkError] = useState<string | null>(null);
  const [personBulkDeleteTargets, setPersonBulkDeleteTargets] = useState<number[]>([]);
  const [rangeSelection, setRangeSelection] = useState<{
    personnel: PersonnelSummary;
    startDate: string;
    hoverDate?: string;
  } | null>(null);

  const clearRangeSelection = () => {
    setRangeSelection(null);
  };

  const openPersonBulkModal = (
    personnel: PersonnelSummary,
    startDate?: string,
    endDate?: string,
    existingStatus?: DailyStatusRecord | null,
  ) => {
    clearRangeSelection();
    setPersonBulkError(null);
    setPersonBulkTarget(personnel);
    const resolvedStart = startDate ?? (filters.startDate ? filters.startDate.slice(0, 10) : '');
    const resolvedEnd = endDate ?? (filters.endDate ? filters.endDate.slice(0, 10) : '');
    const dateKeys = enumerateDateKeys(resolvedStart, resolvedEnd);
    const existingStatusesInRange = dateKeys
      .map((key) => statusMatrix.get(personnel.personnelId)?.get(key))
      .filter((record): record is DailyStatusRecord => Boolean(record));

    const isFullRangeCovered = existingStatusesInRange.length === dateKeys.length && dateKeys.length > 0;
    const preferredStatus = existingStatus ?? existingStatusesInRange[0] ?? null;

    setPersonBulkDeleteTargets(
      isFullRangeCovered
        ? existingStatusesInRange
            .map((record) => record.dailyStatusId)
            .filter((id): id is number => typeof id === 'number')
        : [],
    );

    setPersonBulkForm({
      startDate: resolvedStart,
      endDate: resolvedEnd,
      statusType: preferredStatus?.statusType ?? 'Assignment',
      projectCode: preferredStatus?.projectCode ?? '',
      projectName: preferredStatus?.projectName ?? '',
      location: preferredStatus?.location ?? '',
      note: preferredStatus?.note ?? '',
    });
  };

  const closePersonBulkModal = () => {
    if (isPersonBulkSubmitting) {
      return;
    }
    setPersonBulkTarget(null);
    setPersonBulkError(null);
    setPersonBulkDeleteTargets([]);
    clearRangeSelection();
  };

  const handlePersonBulkChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = event.target;
    const field = name as keyof BulkFormState;
    if (field === 'statusType') {
      const nextStatus = value as PersonnelStatusType;
      setPersonBulkForm((prev) => ({
        ...prev,
        statusType: nextStatus,
        ...(nextStatus !== 'Assignment'
          ? {
              projectCode: '',
              projectName: '',
              location: '',
            }
          : {}),
      }));
      return;
    }
    if (field === 'projectCode') {
      const nextOption = PROJECT_ASSIGNMENT_OPTIONS.find((option) => option.code === value);
      setPersonBulkForm((prev) => ({
        ...prev,
        projectCode: value,
        projectName: nextOption?.projectName ?? '',
        location: nextOption?.locations.includes(prev.location) ? prev.location : '',
      }));
      return;
    }
    setPersonBulkForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handlePersonBulkSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!personBulkTarget) {
      return;
    }
    if (!personBulkForm.startDate || !personBulkForm.endDate) {
      setPersonBulkError('Tarih araligi zorunludur.');
      return;
    }
    if (personBulkForm.startDate > personBulkForm.endDate) {
      setPersonBulkError('Baslangic tarihi bitisten once olmalidir.');
      return;
    }
    try {
      setIsPersonBulkSubmitting(true);
      setPersonBulkError(null);
      await bulkUpsertDailyStatuses({
        personnelIds: [personBulkTarget.personnelId],
        startDate: personBulkForm.startDate,
        endDate: personBulkForm.endDate,
        statusType: personBulkForm.statusType,
        projectCode: personBulkForm.projectCode || undefined,
        projectName: personBulkForm.projectName || undefined,
        location: personBulkForm.location || undefined,
        note: personBulkForm.note || undefined,
        actor: user?.username ?? undefined,
      });
      await Promise.all([reloadStatuses(), reloadPersonnel()]);
      closePersonBulkModal();
    } catch (error: unknown) {
      console.error('Person bulk save failed', error);
      setPersonBulkError('Toplu kayit kaydedilemedi.');
    } finally {
      setIsPersonBulkSubmitting(false);
    }
  };

  const handlePersonBulkDelete = async () => {
    if (!personBulkDeleteTargets.length) {
      return;
    }
    try {
      setIsPersonBulkSubmitting(true);
      setPersonBulkError(null);
      await Promise.all(personBulkDeleteTargets.map((id) => deleteDailyStatus(id)));
      await Promise.all([reloadStatuses(), reloadPersonnel()]);
      closePersonBulkModal();
    } catch (error: unknown) {
      console.error('Person bulk delete failed', error);
      setPersonBulkError('Kayitlar silinemedi.');
    } finally {
      setIsPersonBulkSubmitting(false);
    }
  };

  const getRangeBounds = (start: string, end: string) => {
    if (start <= end) {
      return { rangeStart: start, rangeEnd: end };
    }
    return { rangeStart: end, rangeEnd: start };
  };

  const isCellInSelection = (personnelId: number, date: string) => {
    if (!rangeSelection || rangeSelection.personnel.personnelId !== personnelId) {
      return false;
    }
    const hoverDate = rangeSelection.hoverDate ?? rangeSelection.startDate;
    const { rangeStart, rangeEnd } = getRangeBounds(rangeSelection.startDate, hoverDate);
    return date >= rangeStart && date <= rangeEnd;
  };

  const handleCellClick = (
    event: React.MouseEvent<HTMLTableCellElement>,
    personnel: PersonnelSummary,
    date: string,
  ) => {
    if (event.detail > 1) {
      return;
    }
    if (!rangeSelection || rangeSelection.personnel.personnelId !== personnel.personnelId) {
      setRangeSelection({
        personnel,
        startDate: date,
        hoverDate: date,
      });
      return;
    }
    const { rangeStart, rangeEnd } = getRangeBounds(rangeSelection.startDate, date);
    let existingStatus: DailyStatusRecord | null = null;
    if (rangeStart === rangeEnd) {
      existingStatus = statusMatrix.get(personnel.personnelId)?.get(rangeStart) ?? null;
    }
    openPersonBulkModal(personnel, rangeStart, rangeEnd, existingStatus);
  };

  const handleCellMouseEnter = (personnel: PersonnelSummary, date: string) => {
    setRangeSelection((prev) => {
      if (!prev || prev.personnel.personnelId !== personnel.personnelId) {
        return prev;
      }
      if (prev.hoverDate === date) {
        return prev;
      }
      return {
        ...prev,
        hoverDate: date,
      };
    });
  };

  const handleCellContextMenu = (event: React.MouseEvent<HTMLTableCellElement>) => {
    if (!rangeSelection) {
      return;
    }
    event.preventDefault();
    clearRangeSelection();
  };

  const handleCellDoubleClick = (personnel: PersonnelSummary, date: string) => {
    clearRangeSelection();
    const existing = statusMatrix.get(personnel.personnelId)?.get(date) ?? null;
    openPersonBulkModal(personnel, date, date, existing);
  };

  const renderCell = (personnel: PersonnelSummary, dayKey: string) => {
    const status = statusMatrix.get(personnel.personnelId)?.get(dayKey);
    const type = status?.statusType ?? 'Normal';
    const color = PERSONNEL_STATUS_COLORS[type];
    const baseCode = STATUS_CODES[type] ?? '';
    const displayCode =
      type === 'Assignment' && status?.projectCode
        ? `${baseCode} (${status.projectCode})`
        : baseCode;
    const title = status
      ? `${PERSONNEL_STATUS_LABELS[type]}${status.projectName ? ` · ${status.projectName}` : ''}${
        status.location ? ` · ${status.location}` : ''
      }`
      : PERSONNEL_STATUS_LABELS.Normal;

    return (
      <td
        key={dayKey}
        className={`calendar-cell status-${type}${isCellInSelection(personnel.personnelId, dayKey) ? ' calendar-cell-selected' : ''}`}
        style={{ backgroundColor: color }}
        title={title}
        onClick={(event) => handleCellClick(event, personnel, dayKey)}
        onDoubleClick={() => handleCellDoubleClick(personnel, dayKey)}
        onMouseEnter={() => handleCellMouseEnter(personnel, dayKey)}
        onContextMenu={handleCellContextMenu}
        role="gridcell"
      >
        <span>{displayCode}</span>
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
  const showAssignmentFields = personBulkForm.statusType === 'Assignment';
  const selectedProjectOption = useMemo(
    () => PROJECT_ASSIGNMENT_OPTIONS.find((option) => option.code === personBulkForm.projectCode) ?? null,
    [personBulkForm.projectCode],
  );
  const availableLocations = selectedProjectOption?.locations ?? [];
  const visiblePersonnelList = useMemo(() => {
    if (!personnelList) {
      return [];
    }
    const projectCode = filters.project?.trim();
    if (!projectCode) {
      return personnelList;
    }
    if (!statusData || statusData.length === 0) {
      return [];
    }
    const matchingPersonnelIds = new Set<number>();
    statusData.forEach((record) => {
      if (record.projectCode === projectCode) {
        matchingPersonnelIds.add(record.personnelId);
      }
    });
    return personnelList.filter((person) => matchingPersonnelIds.has(person.personnelId));
  }, [personnelList, filters.project, statusData]);
  const personnelDataExists = Boolean(personnelList && personnelList.length > 0);
  const hasVisiblePersonnel = visiblePersonnelList.length > 0;
  const csvData = useMemo(() => {
    if (!hasVisiblePersonnel || days.length === 0) {
      return [];
    }
    const header = [
      'Personel',
      'Departman',
      ...days.map((day) => {
        const date = new Date(day.key);
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${d}.${m}.${y}`;
      }),
      'Toplam',
    ];

    const rows = visiblePersonnelList.map((personnel) => {
      const personStatuses = statusMatrix.get(personnel.personnelId);
      const row: string[] = [personnel.fullName, personnel.department ?? ''];

      days.forEach((day) => {
        const status = personStatuses?.get(day.key);
        const type = status?.statusType ?? 'Normal';
        const baseCode = STATUS_CODES[type] ?? '';
        const cellValue =
          type === 'Assignment' && status?.projectCode
            ? `${baseCode} (${status.projectCode})`
            : baseCode;
        row.push(cellValue);
      });

      const total =
        personStatuses
          ? Array.from(personStatuses.values()).filter((record) => record.statusType !== 'Normal')
            .length
          : 0;
      row.push(total.toString());
      return row;
    });

    return [header, ...rows];
  }, [visiblePersonnelList, days, statusMatrix, hasVisiblePersonnel]);
  const canExport = csvData.length > 1;
  const csvFilename = useMemo(() => {
    const start = filters.startDate ? filters.startDate.slice(0, 10) : 'baslangic';
    const end = filters.endDate ? filters.endDate.slice(0, 10) : 'bitis';
    return `personel-takvimi-${start}-${end}.csv`;
  }, [filters.startDate, filters.endDate]);

  const monthSegments = useMemo(() => {
    if (days.length === 0) {
      return [];
    }
    const segments: Array<{ key: string; label: string; colSpan: number }> = [];
    let currentDate = new Date(days[0].key);
    let currentKey = `${currentDate.getFullYear()}-${currentDate.getMonth()}`;
    let colSpan = 0;

    days.forEach((day) => {
      const date = new Date(day.key);
      const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
      if (monthKey !== currentKey) {
        const label = currentDate.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
        segments.push({
          key: currentKey,
          label,
          colSpan,
        });
        currentDate = date;
        currentKey = monthKey;
        colSpan = 0;
      }
      colSpan += 1;
    });

    const finalLabel = currentDate.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
    segments.push({
      key: currentKey,
      label: finalLabel,
      colSpan,
    });

    return segments;
  }, [days]);
  const projectOptions = useMemo(() => {
    if (!statusData) {
      return [];
    }
    return Array.from(
      new Set(
        statusData
          .map((record) => record.projectCode)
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
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_auto_auto_1fr]">
      <div className="mb-8 flex flex-col ">
        <div >
          <h2 className="text-slate-900 text-2xl font-bold">Personel Takvim</h2>
        </div>
      </div>
      <Card className="mb-2">
        <CardContent className="space-y-4 !pt-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-3">
      <PersonnelFilterBar
        departments={departments}
        showProjectField
        showLocationField
        projectOptions={projectOptions}
        locationOptions={locationOptions}
        onRefresh={() => void reloadStatuses()}
        canExport={canExport}
        csvData={csvData}
        csvFilename={csvFilename}
      />
            </div>
          </div>
        </CardContent>
      </Card>
     <Card className="mb-2">
        <CardContent className="space-y-4 !pt-2 !pb-2">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-3">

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
           </div>
          </div>
        </CardContent>
      </Card>
      {anyLoading && (
        <div className="calendar-status-message">Veriler yukleniyor...</div>
      )}

      {errorMessage && (
        <div className="calendar-status-message error">{errorMessage}</div>
      )}

      {!anyLoading && !personnelDataExists && (
        <div className="calendar-status-message">Gosterilecek personel bulunamadi.</div>
      )}

      {!anyLoading
        && personnelDataExists
        && !hasVisiblePersonnel
        && Boolean(filters.project?.trim()) && (
          <div className="calendar-status-message">
            Secilen proje icin gosterilecek personel bulunamadi.
          </div>
      )}

      {!anyLoading && hasVisiblePersonnel && (
        <div
          className="calendar-grid-wrapper"
          style={{ maxHeight: 'calc(100vh - 320px)', overflow: 'auto' }}
        >
          <table className="personnel-calendar-table" role="grid">
            <thead>
              <tr>
                <th
                  className="sticky-col person-meta"
                  rowSpan={2}
                  style={{
                    position: 'sticky',
                    left: 0,
                    top: 0,
                    zIndex: 30,
                    backgroundColor: '#f2f2f2',
                  }}
                >
                  Personel
                </th>
                {monthSegments.map((segment) => (
                  <th
                    key={segment.key}
                    className="month-header-cell"
                    colSpan={segment.colSpan}
                    style={{
                      position: 'sticky',
                      top: 0,
                      zIndex: 20,
                      backgroundColor: '#f2f2f2',
                    }}
                  >
                    {segment.label}
                  </th>
                ))}
                <th
                  className="total-column"
                  rowSpan={2}
                  style={{
                    position: 'sticky',
                    right: 0,
                    top: 0,
                    zIndex: 30,
                    backgroundColor: '#f2f2f2',
                  }}
                >
                  Toplam
                </th>
              </tr>
              <tr>
                {days.map((day) => (
                  <th
                    key={day.key}
                    style={{
                      position: 'sticky',
                      top: 40,
                      zIndex: 20,
                      backgroundColor: '#f2f2f2',
                    }}
                  >
                    <span className="day-number">{day.label} </span>
                    <span className="day-weekday">{day.weekday}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visiblePersonnelList.map((personnel) => (
                <tr key={personnel.personnelId}>
                  <td
                    className="sticky-col person-meta"
                    style={{
                      position: 'sticky',
                      left: 0,
                      zIndex: 10,
                      backgroundColor: '#f8f9fa',
                    }}
                  >
                    <div className="person-name-row">
                      <div className="person-name">{personnel.fullName}</div>
                    </div>
                    <div className="person-meta-secondary">
                      <span>{personnel.department ?? 'Departman Yok'}</span>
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
      <Modal
        isOpen={Boolean(personBulkTarget)}
        onClose={closePersonBulkModal}
        title={
          personBulkTarget
            ? `${personBulkTarget.fullName} · ${personBulkForm.startDate}${
              personBulkForm.endDate !== personBulkForm.startDate
                ? ` - ${personBulkForm.endDate}`
                : ''
            }`
            : 'Toplu Kayit'
        }
      >
        {personBulkTarget && (
          <form className="bulk-status-form" onSubmit={handlePersonBulkSubmit}>
            {personBulkError && <div className="form-error">{personBulkError}</div>}
            <div className="bulk-form-grid two-columns">
              <label className="bulk-field">
                <span className="field-label">Baslangic Tarihi</span>
                <input
                  type="date"
                  name="startDate"
                  value={personBulkForm.startDate}
                  onChange={handlePersonBulkChange}
                  required
                />
              </label>
              <label className="bulk-field">
                <span className="field-label">Bitis Tarihi</span>
                <input
                  type="date"
                  name="endDate"
                  value={personBulkForm.endDate}
                  onChange={handlePersonBulkChange}
                  required
                />
              </label>
            </div>
            <div className="bulk-form-grid">
              <label className="bulk-field">
                <span className="field-label">Durum</span>
                <select
                  name="statusType"
                  value={personBulkForm.statusType}
                  onChange={handlePersonBulkChange}
                >
                  {PERSONNEL_STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {PERSONNEL_STATUS_LABELS[option.value]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {showAssignmentFields && (
              <>
                <div className="bulk-form-grid two-columns">
                  <label className="bulk-field">
                    <span className="field-label">Proje Kodu</span>
                    <select
                      name="projectCode"
                      value={personBulkForm.projectCode}
                      onChange={handlePersonBulkChange}
                    >
                      <option value="">Proje kodu secin</option>
                      {PROJECT_ASSIGNMENT_OPTIONS.map((option) => (
                        <option key={option.code} value={option.code}>
                          {option.code}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="bulk-field">
                    <span className="field-label">Proje Adi</span>
                    <input
                      type="text"
                      name="projectName"
                      value={personBulkForm.projectName}
                      readOnly
                      placeholder="Proje kodu seciniz"
                    />
                  </label>
                </div>
                <div className="bulk-form-grid">
                  <label className="bulk-field">
                    <span className="field-label">Lokasyon</span>
                    <select
                      name="location"
                      value={personBulkForm.location}
                      onChange={handlePersonBulkChange}
                      disabled={!selectedProjectOption}
                    >
                      <option value="">
                        {selectedProjectOption ? 'Lokasyon secin' : 'Once proje secin'}
                      </option>
                      {availableLocations.map((location) => (
                        <option key={location} value={location}>
                          {location}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </>
            )}
            <div className="form-actions">
              <button
                type="button"
                className="calendar-secondary-button"
                onClick={closePersonBulkModal}
                disabled={isPersonBulkSubmitting}
              >
                Iptal
              </button>
              {personBulkDeleteTargets.length > 0 && (
                <button
                  type="button"
                  className="calendar-danger-button"
                  onClick={handlePersonBulkDelete}
                  disabled={isPersonBulkSubmitting}
                >
                  {personBulkDeleteTargets.length > 1 ? 'Kayitlari Sil' : 'Kaydi Sil'}
                </button>
              )}
              <button
                type="submit"
                className="calendar-primary-button"
                disabled={isPersonBulkSubmitting}
              >
                {isPersonBulkSubmitting ? 'Kaydediliyor...' : 'Kaydet'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default PersonnelCalendarView;
