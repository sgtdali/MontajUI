import React from 'react';
import { CSVLink } from 'react-csv';
import { usePersonnelFilters } from '../../context/PersonnelFiltersContext';
import { Button } from '../ui/button';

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

  return (
    <div className={`personnel-filter-bar${compact ? ' compact' : ''}`}>
      {showDateRange && (
        <div className="filter-group date-range">
          <label>
            Baslangic
            <input
              type="date"
              name="startDate"
              value={filters.startDate ? filters.startDate.slice(0, 10) : ''}
              onChange={(event) => setDateRange(event.target.value, filters.endDate)}
            />
          </label>
          <label>
            Bitis
            <input
              type="date"
              name="endDate"
              value={filters.endDate ? filters.endDate.slice(0, 10) : ''}
              onChange={(event) => setDateRange(filters.startDate, event.target.value)}
            />
          </label>
        </div>
      )}

      <div className="filter-group">
        <label htmlFor="departmentSelect">Departman</label>
        <select
          id="departmentSelect"
          value={filters.department ?? ''}
          onChange={(event) => setDepartment(event.target.value || undefined)}
        >
          <option value="">Tum departmanlar</option>
          {departments.map((department) => (
            <option key={department} value={department}>
              {department}
            </option>
          ))}
        </select>
      </div>

      {showProjectField && (
        <div className="filter-group">
          <label htmlFor="projectSelect">Proje</label>
          <select
            id="projectSelect"
            value={filters.project ?? ''}
            onChange={(event) => setProject(event.target.value || undefined)}
          >
            <option value="">Tum projeler</option>
            {projectOptions.map((project) => (
              <option key={project} value={project}>
                {project}
              </option>
            ))}
          </select>
        </div>
      )}

      {showLocationField && (
        <div className="filter-group">
          <label htmlFor="locationSelect">Lokasyon</label>
          <select
            id="locationSelect"
            value={filters.location ?? ''}
            onChange={(event) => setLocation(event.target.value || undefined)}
          >
            <option value="">Tum lokasyonlar</option>
            {locationOptions.map((location) => (
              <option key={location} value={location}>
                {location}
              </option>
            ))}
          </select>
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

