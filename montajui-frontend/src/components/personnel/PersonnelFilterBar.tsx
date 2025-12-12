import React from 'react';
import * as XLSX from 'xlsx';
import { usePersonnelFilters } from '../../context/PersonnelFiltersContext';
import { Button } from '../ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

type PersonnelFilterBarProps = {
  departments: string[];
  compact?: boolean;
  showProjectField?: boolean;
  showLocationField?: boolean;
  projectOptions?: string[];
  locationOptions?: string[];
  showDateRange?: boolean;
  onRefresh?: () => void;
  canExport?: boolean;
  csvData?: any[];
  csvFilename?: string;
};

const CLEAR_SELECT_VALUE = '__clear__';

const PersonnelFilterBar: React.FC<PersonnelFilterBarProps> = ({
  departments,
  compact = false,
  showProjectField = false,
  showLocationField = false,
  projectOptions = [],
  locationOptions = [],
  showDateRange = true,
  onRefresh,
  canExport = false,
  csvData = [],
  csvFilename = 'export.csv',
}) => {
  const {
    filters,
    setDateRange,
    setDepartment,
    setProject,
    setLocation,
    setSearch,
    resetFilters,
  } = usePersonnelFilters();
  const startDateValue = filters.startDate ? filters.startDate.slice(0, 10) : '';
  const endDateValue = filters.endDate ? filters.endDate.slice(0, 10) : '';

  const handleExportXlsx = () => {
    if (!csvData || csvData.length === 0) {
      return;
    }
    const worksheet = XLSX.utils.aoa_to_sheet(csvData);
    // Header'daki tarihleri (dd.mm.yyyy) gerçek tarih hücresine çevirip formatla
    const header = csvData[0] ?? [];
    for (let col = 2; col < header.length - 1; col += 1) {
      const cellRef = XLSX.utils.encode_cell({ r: 0, c: col });
      const raw = header[col];
      if (typeof raw === 'string') {
        const [dd, mm, yyyy] = raw.split('.').map((part) => Number(part));
        if (!Number.isNaN(dd) && !Number.isNaN(mm) && !Number.isNaN(yyyy)) {
          worksheet[cellRef] = {
            t: 'd',
            v: new Date(yyyy, mm - 1, dd),
            z: 'dd.mm.yyyy',
          };
        }
      }
    }
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Takvim');
    const safeName = csvFilename?.replace(/\.csv$/i, '') || 'personel-takvimi';
    XLSX.writeFile(workbook, `${safeName}.xlsx`);
  };

  return (
    <div className={`personnel-filter-bar${compact ? ' compact' : ''}`}>
      {showDateRange && (
        <div className="filter-group date-range">
          <label>
            Baslangic
            <input
              type="date"
              name="startDate"
              value={startDateValue}
              onChange={(event) => setDateRange(event.target.value, filters.endDate)}
            />
          </label>
          <label>
            Bitis
            <input
              type="date"
              name="endDate"
              value={endDateValue}
              onChange={(event) => setDateRange(filters.startDate, event.target.value)}
            />
          </label>
        </div>
      )}

      <div className="filter-group">
        <label htmlFor="departmentSelect">Departman</label>
        <Select
          value={filters.department ?? undefined}
          onValueChange={(value) =>
            setDepartment(value === CLEAR_SELECT_VALUE ? undefined : value)
          }
        >
          <SelectTrigger id="departmentSelect" className="w-full">
            <SelectValue placeholder="Tum departmanlar" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={CLEAR_SELECT_VALUE}>Tum departmanlar</SelectItem>
            {departments.map((department) => (
              <SelectItem key={department} value={department}>
                {department}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {showProjectField && (
        <div className="filter-group">
          <label htmlFor="projectSelect">Proje</label>
          <Select
            value={filters.project ?? undefined}
            onValueChange={(value) =>
              setProject(value === CLEAR_SELECT_VALUE ? undefined : value)
            }
          >
            <SelectTrigger id="projectSelect" className="w-full">
              <SelectValue placeholder="Tum projeler" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={CLEAR_SELECT_VALUE}>Tum projeler</SelectItem>
              {projectOptions.map((project) => (
                <SelectItem key={project} value={project}>
                  {project}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {showLocationField && (
        <div className="filter-group">
          <label htmlFor="locationSelect">Lokasyon</label>
          <Select
            value={filters.location ?? undefined}
            onValueChange={(value) =>
              setLocation(value === CLEAR_SELECT_VALUE ? undefined : value)
            }
          >
            <SelectTrigger id="locationSelect" className="w-full">
              <SelectValue placeholder="Tum lokasyonlar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={CLEAR_SELECT_VALUE}>Tum lokasyonlar</SelectItem>
              {locationOptions.map((location) => (
                <SelectItem key={location} value={location}>
                  {location}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="filter-group search-input">
        <label htmlFor="searchInput">Ara</label>
        <input
          id="searchInput"
          type="search"
          placeholder="Ad, rol veya proje"
          value={filters.search ?? ''}
          onChange={(event) => setSearch(event.target.value || undefined)}
        />
      </div>

      <div className="filter-group actions">
        <Button
          className="bg-[#030213] text-white hover:bg-[#030213]/90"
          onClick={() => resetFilters()}
        >
          Sifirla
        </Button>
        {onRefresh && (
          <Button
            className="bg-[#030213] text-white hover:bg-[#030213]/90"
            onClick={onRefresh}
          >
            Yenile
          </Button>
        )}
        {canExport && (
          <Button
            className="bg-[#030213] text-white hover:bg-[#030213]/90"
            onClick={handleExportXlsx}
          >
            Excel Ciktisi
          </Button>
        )}
      </div>
    </div>
  );
};

export default PersonnelFilterBar;
