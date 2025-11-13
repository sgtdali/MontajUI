import React, { useState } from 'react';
import { CSVLink } from 'react-csv';
import { usePersonnelFilters } from '../../context/PersonnelFiltersContext';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Calendar } from '../ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../ui/popover';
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

const toSelectableDate = (value?: string) => {
  if (!value) {
    return undefined;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
};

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
  const [startCalendarOpen, setStartCalendarOpen] = useState(false);
  const [endCalendarOpen, setEndCalendarOpen] = useState(false);

  const startDateValue = filters.startDate ? filters.startDate.slice(0, 10) : '';
  const endDateValue = filters.endDate ? filters.endDate.slice(0, 10) : '';

  const handleStartDateSelect = (date?: Date) => {
    if (!date) {
      return;
    }

    const nextStart = new Date(date);
    nextStart.setHours(0, 0, 0, 0);
    setDateRange(nextStart.toISOString(), filters.endDate);
    setStartCalendarOpen(false);
  };

  const handleEndDateSelect = (date?: Date) => {
    if (!date) {
      return;
    }

    const nextEnd = new Date(date);
    nextEnd.setHours(23, 59, 59, 999);
    setDateRange(filters.startDate, nextEnd.toISOString());
    setEndCalendarOpen(false);
  };

  const selectedStartDate = toSelectableDate(filters.startDate);
  const selectedEndDate = toSelectableDate(filters.endDate);

  return (
    <div className={`personnel-filter-bar${compact ? ' compact' : ''}`}>
      {showDateRange && (
        <div className="filter-group date-range">
          <div className="date-field">
            <label htmlFor="startDatePicker">Baslangic</label>
            <Popover open={startCalendarOpen} onOpenChange={setStartCalendarOpen}>
              <PopoverTrigger asChild>
                <Input
                  id="startDatePicker"
                  readOnly
                  placeholder="gg/aa/yyyy"
                  value={startDateValue}
                  className="cursor-pointer"
                  onFocus={() => setStartCalendarOpen(true)}
                />
              </PopoverTrigger>
              <PopoverContent className="p-0">
                <Calendar
                  mode="single"
                  selected={selectedStartDate}
                  defaultMonth={selectedStartDate}
                  onSelect={handleStartDateSelect}
                />
              </PopoverContent>
            </Popover>
          </div>
          <div className="date-field">
            <label htmlFor="endDatePicker">Bitis</label>
            <Popover open={endCalendarOpen} onOpenChange={setEndCalendarOpen}>
              <PopoverTrigger asChild>
                <Input
                  id="endDatePicker"
                  readOnly
                  placeholder="gg/aa/yyyy"
                  value={endDateValue}
                  className="cursor-pointer"
                  onFocus={() => setEndCalendarOpen(true)}
                />
              </PopoverTrigger>
              <PopoverContent className="p-0">
                <Calendar
                  mode="single"
                  selected={selectedEndDate}
                  defaultMonth={selectedEndDate}
                  onSelect={handleEndDateSelect}
                />
              </PopoverContent>
            </Popover>
          </div>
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
          <Button className="bg-[#030213] text-white hover:bg-[#030213]/90" asChild>
            <CSVLink
              data={csvData}
              filename={csvFilename}
            >
              Excel Ciktisi
            </CSVLink>
          </Button>
        )}
      </div>
    </div>
  );
};

export default PersonnelFilterBar;

