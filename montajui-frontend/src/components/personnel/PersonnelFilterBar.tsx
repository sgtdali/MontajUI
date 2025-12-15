import React from 'react';
import * as XLSX from 'xlsx';
import { usePersonnelFilters } from '../../context/PersonnelFiltersContext';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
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
    <div className={`space-y-4 ${compact ? '' : ''}`}>
      <div className="grid gap-4 md:grid-cols-4">
        {showDateRange && (
          <div className="grid gap-2">
            <label className="text-sm font-semibold text-slate-700" htmlFor="startDate">Başlangıç</label>
            <Input
              id="startDate"
              type="date"
              value={startDateValue}
              onChange={(event) => setDateRange(event.target.value, filters.endDate)}
              className="bg-white"
            />
          </div>
        )}
        {showDateRange && (
          <div className="grid gap-2">
            <label className="text-sm font-semibold text-slate-700" htmlFor="endDate">Bitiş</label>
            <Input
              id="endDate"
              type="date"
              value={endDateValue}
              onChange={(event) => setDateRange(filters.startDate, event.target.value)}
              className="bg-white"
            />
          </div>
        )}
        <div className="grid gap-2">
          <label className="text-sm font-semibold text-slate-700" htmlFor="departmentSelect">Departman</label>
          <Select
            value={filters.department ?? undefined}
            onValueChange={(value) =>
              setDepartment(value === CLEAR_SELECT_VALUE ? undefined : value)
            }
          >
            <SelectTrigger id="departmentSelect" className="w-full">
              <SelectValue placeholder="Tüm departmanlar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={CLEAR_SELECT_VALUE}>Tüm departmanlar</SelectItem>
              {departments.map((department) => (
                <SelectItem key={department} value={department}>
                  {department}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {showProjectField && (
          <div className="grid gap-2">
            <label className="text-sm font-semibold text-slate-700" htmlFor="projectSelect">Proje</label>
            <Select
              value={filters.project ?? undefined}
              onValueChange={(value) =>
                setProject(value === CLEAR_SELECT_VALUE ? undefined : value)
              }
            >
              <SelectTrigger id="projectSelect" className="w-full">
                <SelectValue placeholder="Tüm projeler" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={CLEAR_SELECT_VALUE}>Tüm projeler</SelectItem>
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
          <div className="grid gap-2">
            <label className="text-sm font-semibold text-slate-700" htmlFor="locationSelect">Lokasyon</label>
            <Select
              value={filters.location ?? undefined}
              onValueChange={(value) =>
                setLocation(value === CLEAR_SELECT_VALUE ? undefined : value)
              }
            >
              <SelectTrigger id="locationSelect" className="w-full">
                <SelectValue placeholder="Tüm lokasyonlar" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={CLEAR_SELECT_VALUE}>Tüm lokasyonlar</SelectItem>
                {locationOptions.map((location) => (
                  <SelectItem key={location} value={location}>
                    {location}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="grid gap-2 md:col-span-1">
          <label className="text-sm font-semibold text-slate-700" htmlFor="searchInput">Ara</label>
          <div className="flex gap-2">
            <Input
              id="searchInput"
              type="search"
              placeholder="Ad, rol veya proje"
              value={filters.search ?? ''}
              onChange={(event) => setSearch(event.target.value || undefined)}
              className="bg-white"
            />    
          </div>
        </div>
          <div className="grid gap-2 md:col-span-1">
             <div className="mb-5"></div>
              <div className="flex gap-2">
                        <Button
                        className="bg-[#030213] text-white hover:bg-[#030213]/90"
                        onClick={() => resetFilters()}
                      >
                        Sıfırla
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
                          Excel Çıktısı
                        </Button>
        )}
      </div>
      </div>
      </div>


    </div>
  );
};

export default PersonnelFilterBar;
