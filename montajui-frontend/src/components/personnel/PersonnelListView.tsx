import React, {
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePersonnelFilters } from '../../context/PersonnelFiltersContext';
import PersonnelFilterBar from './PersonnelFilterBar';
import { useDailyStatuses, usePersonnelList } from '../../hooks/usePersonnelData';
import Modal from '../Modal';
import {
  bulkCreatePersonnel,
  createPersonnel,
  deletePersonnel,
  updatePersonnel,
} from '../../api/personnel';
import type {
  DailyStatusRecord,
  PersonnelCsvRecord,
  PersonnelEmploymentStatus,
  PersonnelRequestPayload,
  PersonnelSummary,
} from '../../types/personnel';
import { PERSONNEL_STATUS_LABELS } from '../../types/personnel';
import PersonnelProfileView from './PersonnelProfileView';
import { useAuth } from '../../context/AuthContext';
import PersonnelDialog, { type PersonnelForm } from "./PersonnelDialog";
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table';
import { Plus, Search, Pencil, Trash2, Upload, Download } from 'lucide-react';

type NewPersonFormState = {
  firstName: string;
  lastName: string;
  department: 'Kurulum' | 'Montaj';
  role:
  | 'Akiskan Operatoru'
  | 'Elektrik Operatoru'
  | 'Kurulum Muhendisi'
  | 'Kurulum Ekip Lideri'
  | 'Mekanik Operatoru'
  | 'Montaj Muhendisi'
  | 'Montaj Ekip Lideri';
  employmentStatus: PersonnelEmploymentStatus;
};

type SortColumn = 'fullName' | 'department' | 'role' | 'project' | 'location';
type SortDirection = 'asc' | 'desc' | null;

type SortState = {
  column: SortColumn | null;
  direction: SortDirection;
};

const PersonnelListView: React.FC = () => {
  const { filters, setSelectedPersonnel } = usePersonnelFilters();
  const { user } = useAuth();
  const [profilePersonId, setProfilePersonId] = useState<number | null>(null);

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
  const todayKey = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today.toISOString().slice(0, 10);
  }, []);
  const personnelIdsForStatus = useMemo(
    () => (personnelList ? personnelList.map((person) => person.personnelId) : []),
    [personnelList],
  );
  const dailyStatusQuery = useMemo(() => {
    if (!personnelList || personnelList.length === 0) {
      return null;
    }
    return {
      startDate: todayKey,
      endDate: todayKey,
      personnelIds: personnelIdsForStatus,
    };
  }, [personnelIdsForStatus, personnelList, todayKey]);
  const {
    data: todaysStatuses,
    error: dailyStatusesError,
    reload: reloadDailyStatuses,
  } = useDailyStatuses(dailyStatusQuery);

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
  const [editingPerson, setEditingPerson] = useState<PersonnelSummary | null>(null);
  const [sortState, setSortState] = useState<SortState>({
    column: null,
    direction: null,
  });
  const roleOptions = useMemo(
    () => (
      newPersonForm.department === 'Montaj'
        ? ['Mekanik Operatoru', 'Montaj Muhendisi', 'Montaj Ekip Lideri']
        : ['Akiskan Operatoru', 'Elektrik Operatoru', 'Kurulum Muhendisi', 'Kurulum Ekip Lideri']
    ),
    [newPersonForm.department],
  );
  const collator = useMemo(
    () => new Intl.Collator('tr', { sensitivity: 'base' }),
    [],
  );
  const isEditMode = editingPerson !== null;
  const todaysStatusMap = useMemo(() => {
    const map = new Map<number, DailyStatusRecord>();
    if (!todaysStatuses) {
      return map;
    }
    todaysStatuses.forEach((status) => {
      if (!map.has(status.personnelId) || status.statusType !== 'Normal') {
        map.set(status.personnelId, status);
      }
    });
    return map;
  }, [todaysStatuses]);

  const projectOptions = useMemo(() => {
    if (!todaysStatuses) {
      return [];
    }
    return Array.from(
      new Set(
        todaysStatuses
          .map((status) => status.projectCode)
          .filter((value): value is string => Boolean(value)),
      ),
    ).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [todaysStatuses]);
  const resolveTodayProject = useCallback((person: PersonnelSummary) => {
    const todaysStatus = todaysStatusMap.get(person.personnelId);
    if (todaysStatus) {
      if (todaysStatus.projectCode) {
        return todaysStatus.projectCode;
      }
      if (todaysStatus.projectName) {
        return todaysStatus.projectName;
      }
      const statusLabel = PERSONNEL_STATUS_LABELS[todaysStatus.statusType];
      return statusLabel ?? '-';
    }
    return person.currentProject ?? person.latestAssignment?.projectName ?? '-';
  }, [todaysStatusMap]);
  const resolveTodayLocation = useCallback((person: PersonnelSummary) => {
    const todaysStatus = todaysStatusMap.get(person.personnelId);
    if (todaysStatus?.location) {
      return todaysStatus.location;
    }
    return person.primaryLocation ?? '-';
  }, [todaysStatusMap]);

  const sortedPersonnelList = useMemo(() => {
    if (!personnelList) {
      return null;
    }

    if (!sortState.column || !sortState.direction) {
      return personnelList;
    }

    const valueFor = (person: PersonnelSummary): string => {
      switch (sortState.column) {
        case 'fullName':
          return person.fullName ?? '';
        case 'department':
          return person.department ?? '';
        case 'role':
          return person.role ?? '';
        case 'project':
          return resolveTodayProject(person);
        case 'location':
          return resolveTodayLocation(person);
        default:
          return '';
      }
    };

    const directionMultiplier = sortState.direction === 'asc' ? 1 : -1;

    return [...personnelList].sort((a, b) => {
      const primaryCompare = collator.compare(valueFor(a), valueFor(b));
      if (primaryCompare !== 0) {
        return primaryCompare * directionMultiplier;
      }
      return collator.compare(a.fullName ?? '', b.fullName ?? '') || a.personnelId - b.personnelId;
    });
  }, [collator, personnelList, sortState, resolveTodayLocation, resolveTodayProject]);

  const visiblePersonnel = useMemo(() => {
    const baseList = sortedPersonnelList ?? personnelList ?? [];
    const projectFilter = filters.project?.trim();
    if (!projectFilter) {
      return baseList;
    }
    if (!todaysStatuses || todaysStatuses.length === 0) {
      return [];
    }
    const matchingIds = new Set<number>();
    todaysStatuses.forEach((status) => {
      if (status.projectCode === projectFilter) {
        matchingIds.add(status.personnelId);
      }
    });
    return baseList.filter((person) => matchingIds.has(person.personnelId));
  }, [sortedPersonnelList, personnelList, filters.project, todaysStatuses]);

  const openNewModal = () => {
    setNewPersonError(null);
    setEditingPerson(null);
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
    setEditingPerson(null);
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
      if (editingPerson) {
        await updatePersonnel(editingPerson.personnelId, payload);
        await reload();
        setSelectedPersonnel([editingPerson.personnelId]);
        setEditingPerson(null);
        setNewModalOpen(false);
      } else {
        const created = await createPersonnel(payload);
        await reload();
        setSelectedPersonnel([created.personnelId]);
        setNewModalOpen(false);
        setProfilePersonId(created.personnelId);
      }
    } catch (error: unknown) {
      console.error('save personnel failed', error);
      setNewPersonError('Personel kaydedilemedi. Lutfen tekrar deneyin.');
    } finally {
      setIsCreating(false);
    }
  };

  const startEditPerson = (person: PersonnelSummary) => {
    setNewPersonError(null);
    const nameParts = person.fullName.trim().split(/\s+/);
    let lastName = '';
    let firstName = person.fullName;
    if (nameParts.length > 1) {
      lastName = nameParts.pop() ?? '';
      firstName = nameParts.join(' ') || firstName;
    }
    const nextDepartment: NewPersonFormState['department'] = person.department === 'Montaj' ? 'Montaj' : 'Kurulum';
    const allowedRoles = nextDepartment === 'Montaj'
      ? ['Mekanik Operatoru', 'Montaj Muhendisi', 'Montaj Ekip Lideri']
      : ['Akiskan Operatoru', 'Elektrik Operatoru', 'Kurulum Muhendisi', 'Kurulum Ekip Lideri'];
    const nextRole = allowedRoles.includes(person.role ?? '')
      ? (person.role as NewPersonFormState['role'])
      : allowedRoles[0] as NewPersonFormState['role'];

    setNewPersonForm({
      firstName,
      lastName,
      department: nextDepartment,
      role: nextRole,
      employmentStatus: person.employmentStatus ?? 'Active',
    });
    setEditingPerson(person);
    setNewModalOpen(true);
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


  const handlePersonProfileOpen = (personnelId: number) => {
    setSelectedPersonnel([personnelId]);
    setProfilePersonId(personnelId);
  };

  const closeProfileModal = () => {
    setProfilePersonId(null);
  };

  const handleRefreshClick = () => {
    if (dailyStatusQuery) {
      void Promise.all([reload(), reloadDailyStatuses()]);
      return;
    }
    void reload();
  };

  const handleSortToggle = (column: SortColumn) => {
    setSortState((prev) => {
      if (prev.column !== column) {
        return { column, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { column, direction: 'desc' };
      }
      if (prev.direction === 'desc') {
        return { column: null, direction: null };
      }
      return { column, direction: 'asc' };
    });
  };

  const countByRoles = useMemo(() => {
    if (!personnelList) {
      return {
        total: 0,
        teamLeads: 0,
        montajEngineers: 0,
        kurulumEngineers: 0,
        mekanikOperators: 0,
        akisOperators: 0,
        elektrikOperators: 0,
      };
    }
    const totals = {
      total: personnelList.length,
      teamLeads: 0,
      montajEngineers: 0,
      kurulumEngineers: 0,
      mekanikOperators: 0,
      akisOperators: 0,
      elektrikOperators: 0,
    };
    personnelList.forEach((person) => {
      const role = person.role ?? '';
      if (role === 'Montaj Ekip Lideri' || role === 'Kurulum Ekip Lideri') {
        totals.teamLeads += 1;
      }
      if (role === 'Montaj Muhendisi') {
        totals.montajEngineers += 1;
      }
      if (role === 'Kurulum Muhendisi') {
        totals.kurulumEngineers += 1;
      }
      if (role === 'Mekanik Operatoru') {
        totals.mekanikOperators += 1;
      }
      if (role === 'Akiskan Operatoru') {
        totals.akisOperators += 1;
      }
      if (role === 'Elektrik Operatoru') {
        totals.elektrikOperators += 1;
      }
    });
    return totals;
  }, [personnelList]);

  const renderSortIndicator = (column: SortColumn) => {
    if (sortState.column !== column || !sortState.direction) {
      return (
        <span className="personnel-sort-indicator" aria-hidden="true">
          ↕
        </span>
      );
    }
    return (
      <span className="personnel-sort-indicator" aria-hidden="true">
        {sortState.direction === 'asc' ? '↑' : '↓'}
      </span>
    );
  };

  const getSortButtonLabel = (column: SortColumn, label: string) => {
    if (sortState.column !== column || !sortState.direction) {
      return `${label} sutununu artan sirala`;
    }
    return sortState.direction === 'asc'
      ? `${label} sutunu artan sirali. Tiklayinca azalan olur`
      : `${label} sutunu azalan sirali. Tiklayinca varsayilan siraya doner`;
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
      person.latestAssignment?.projectCode
        ?? person.currentProject
        ?? person.latestAssignment?.projectName
        ?? '',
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
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_auto_auto_1fr]">
      <div className="mb-8 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-slate-900 text-2xl font-bold">Personel Genel Liste</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportToCsv} disabled={!personnelList || personnelList.length === 0}>
            <Download className="size-4 mr-2" />
            CSV İndir
          </Button>
          {user?.role?.toLowerCase() === 'admin' && (
            <>
              <Button variant="outline" onClick={handleCsvButtonClick} disabled={isImporting}>
                <Upload className="size-4 mr-2" />
                CSV'den Yükle
              </Button>
              <Button onClick={openNewModal}>
                <Plus className="size-4 mr-2" />
                Yeni Personel
              </Button>
            </>
          )}
        </div>
      </div>

      <Card className="mb-2">
        <CardContent className="space-y-4 !pt-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-3">
              <PersonnelFilterBar
                departments={departments}
                compact
                showDateRange={false}
                showProjectField
                projectOptions={projectOptions}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Toplam Personel</p>
          <p className="text-2xl font-bold text-slate-900">{countByRoles.total}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Ekip Lider</p>
          <p className="text-2xl font-bold text-slate-900">{countByRoles.teamLeads}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Mühendis (Montaj/Kurulum)</p>
          <p className="text-2xl font-bold text-slate-900">
            {countByRoles.montajEngineers + countByRoles.kurulumEngineers}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Operatör</p>
          <p className="text-2xl font-bold text-slate-900">
            {countByRoles.mekanikOperators + countByRoles.akisOperators + countByRoles.elektrikOperators}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-0 flex-1 min-h-0 flex flex-col">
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
          <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2 m-4" role="status">
            {importMessage}
          </div>
        )}
        {importError && (
          <div className="text-sm text-destructive bg-red-50 border border-red-200 rounded-md px-3 py-2 m-4" role="alert">
            {importError}
          </div>
        )}

        {isLoading && <div className="text-sm text-slate-600 p-4">Liste yükleniyor...</div>}
        {error && <div className="text-sm text-destructive p-4">{error}</div>}
        {dailyStatusesError && <div className="text-sm text-destructive p-4">{dailyStatusesError}</div>}
        {!isLoading && personnelList && personnelList.length === 0 && (
          <div className="text-sm text-slate-600 p-4">Kriterlere uygun personel bulunamadı.</div>
        )}

        {!isLoading && personnelList && personnelList.length > 0 && (
          <div className="overflow-auto flex-1">
            <Table className="min-w-full text-sm">
              <TableHeader className="bg-slate-50 text-slate-700">
                <TableRow>
                  {[
                    { key: 'fullName', label: 'Personel', className: 'pl-6' },
                    { key: 'department', label: 'Departman', className: 'w-40' },
                    { key: 'role', label: 'Rol', className: 'w-48' },
                    { key: 'project', label: 'Aktif Proje', className: 'w-64' },
                    { key: 'location', label: 'Lokasyon', className: 'w-48' },
                  ].map((col) => (
                    <TableHead
                      key={col.key}
                      className={`px-3 py-3 text-left text-sm font-semibold ${col.className ?? ''}`}
                    >
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 font-semibold text-slate-700"
                        onClick={() => handleSortToggle(col.key as SortColumn)}
                        aria-label={getSortButtonLabel(col.key as SortColumn, col.label)}
                      >
                        {col.label}
                        <span className="text-xs text-slate-500">{renderSortIndicator(col.key as SortColumn)}</span>
                      </button>
                    </TableHead>
                  ))}
                  {user?.role?.toLowerCase() === 'admin' && (
                    <TableHead className="px-3 py-3 text-right text-sm font-semibold w-32">İşlemler</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {visiblePersonnel.map((person) => (
                  <TableRow key={person.personnelId} className="hover:bg-slate-50">
                    <TableCell className="px-3 py-3 pl-6">
                      <button
                        type="button"
                        className="font-semibold text-slate-900 hover:underline text-left"
                        onClick={() => handlePersonProfileOpen(person.personnelId)}
                      >
                        {person.fullName}
                      </button>
                      <div className="text-xs text-slate-500">
                        {person.teamOrProject ?? ''}
                      </div>
                    </TableCell>
                    <TableCell className="px-3 py-3">{person.department ?? '-'}</TableCell>
                    <TableCell className="px-3 py-3">{person.role ?? '-'}</TableCell>
                    <TableCell className="px-3 py-3">{resolveTodayProject(person)}</TableCell>
                    <TableCell className="px-3 py-3">{resolveTodayLocation(person)}</TableCell>
                    {user?.role?.toLowerCase() === 'admin' && (
                      <TableCell className="px-3 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(event) => {
                              event.stopPropagation();
                              startEditPerson(person);
                            }}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(event) => {
                              event.stopPropagation();
                              confirmDelete(person.personnelId, person.fullName);
                            }}
                          >
                            <Trash2 className="size-4 text-red-600" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <PersonnelDialog
          open={isNewModalOpen}
          onOpenChange={(v) => {
            if (!v) closeNewModal();
            else setNewModalOpen(true);
          }}
          title={isEditMode ? "Personel Düzenle" : "Yeni Personel"}
          initial={{
            firstName: newPersonForm.firstName,
            lastName: newPersonForm.lastName,
            department: newPersonForm.department,
            role: newPersonForm.role,
            employmentStatus: newPersonForm.employmentStatus ?? "Active",
          }}
          roleOptions={roleOptions as any}
          submitting={isCreating}
          errorText={newPersonError}
          onSubmit={(f: PersonnelForm) => {
            const payload = {
              fullName: `${f.firstName.trim()} ${f.lastName.trim()}`.trim(),
              department: f.department,
              role: f.role,
              teamOrProject: f.role,
              employmentStatus: f.employmentStatus ?? "Active",
            };
            if (isEditMode && editingPerson) {
              void (async () => {
                try {
                  setIsCreating(true);
                  await updatePersonnel(editingPerson.personnelId, payload);
                  await reload();
                  setSelectedPersonnel([editingPerson.personnelId]);
                  setEditingPerson(null);
                  setNewModalOpen(false);
                } catch (e) {
                  console.error("save personnel failed", e);
                  setNewPersonError("Personel kaydedilemedi. Lutfen tekrar deneyin.");
                } finally {
                  setIsCreating(false);
                }
              })();
            } else {
              void (async () => {
                try {
                  setIsCreating(true);
                  const created = await createPersonnel(payload);
                  await reload();
                  setSelectedPersonnel([created.personnelId]);
                  setNewModalOpen(false);
                  setProfilePersonId(created.personnelId);
                } catch (e) {
                  console.error("save personnel failed", e);
                  setNewPersonError("Personel kaydedilemedi. Lutfen tekrar deneyin.");
                } finally {
                  setIsCreating(false);
                }
              })();
            }
          }}
        />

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

        <Modal
          isOpen={profilePersonId !== null}
          onClose={closeProfileModal}
          title="Bireysel Profil"
        >
          {profilePersonId !== null && (
            <div className="personnel-profile-modal-content">
              <PersonnelProfileView personnelId={profilePersonId} />
            </div>
          )}
        </Modal>
      </div>
    </div>
  );
};

export default PersonnelListView;
