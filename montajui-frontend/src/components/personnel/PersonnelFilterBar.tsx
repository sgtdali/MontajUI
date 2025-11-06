import React, { useMemo } from 'react';
import { usePersonnelFilters } from '../../context/PersonnelFiltersContext';
import {
  PERSONNEL_STATUS_OPTIONS,
  PERSONNEL_STATUS_LABELS,
  type PersonnelStatusType,
} from '../../types/personnel';

type PersonnelFilterBarProps = {
  departments: string[];
  compact?: boolean;
  showProjectField?: boolean;
  showLocationField?: boolean;
  projectOptions?: string[];
  locationOptions?: string[];
  showDateRange?: boolean;
  showStatusPicker?: boolean;
};

const PersonnelFilterBar: React.FC<PersonnelFilterBarProps> = ({
  departments,
  compact = false,
  showProjectField = false,
  showLocationField = false,
  projectOptions = [],
  locationOptions = [],
  showDateRange = true,
  showStatusPicker = true,
}) => {
  const {
    filters,
    setDateRange,
    setDepartment,
    setProject,
    setLocation,
    setSearch,
    setStatusTypes,
    resetFilters,
  } = usePersonnelFilters();

  const statusOptions = useMemo(() => PERSONNEL_STATUS_OPTIONS, []);

  const handleStatusToggle = (status: PersonnelStatusType) => {
    const next = filters.statusTypes.includes(status)
      ? filters.statusTypes.filter((item) => item !== status)
      : [...filters.statusTypes, status];
    setStatusTypes(next);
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

      {showStatusPicker && (
        <div className="filter-group status-picker">
          <span>Durumlar</span>
          <div className="status-options">
            {statusOptions.map((option) => (
              <label key={option.value} className="status-chip">
                <input
                  type="checkbox"
                  checked={filters.statusTypes.includes(option.value)}
                  onChange={() => handleStatusToggle(option.value)}
                />
                <span>{PERSONNEL_STATUS_LABELS[option.value]}</span>
              </label>
            ))}
          </div>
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
        <button
          type="button"
          className="filter-reset-button"
          onClick={() => resetFilters()}
        >
          Sifirla
        </button>
      </div>
    </div>
  );
};

export default PersonnelFilterBar;

