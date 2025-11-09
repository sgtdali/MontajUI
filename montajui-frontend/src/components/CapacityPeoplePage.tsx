import React, {
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  fetchPeopleCapacity,
  type PersonCapacityRow,
} from '../api/operations';
import './CapacityPages.css';

const formatDate = (date: Date) => date.toISOString().slice(0, 10);

const getLoadClass = (load: number) => {
  if (load >= 70) {
    return 'capacity-load-high';
  }
  if (load >= 40) {
    return 'capacity-load-medium';
  }
  return 'capacity-load-low';
};

const CapacityPeoplePage: React.FC = () => {
  const defaultStart = new Date();
  defaultStart.setHours(0, 0, 0, 0);
  const defaultEnd = new Date(defaultStart);
  defaultEnd.setDate(defaultEnd.getDate() + 9);

  const [startDate, setStartDate] = useState(formatDate(defaultStart));
  const [endDate, setEndDate] = useState(formatDate(defaultEnd));
  const [rows, setRows] = useState<PersonCapacityRow[]>([]);
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await fetchPeopleCapacity(startDate, endDate);
        setRows(data);
      } catch (err) {
        console.error('Failed to fetch capacity data', err);
        setError('Kapasite verileri yuklenemedi.');
      } finally {
        setIsLoading(false);
      }
    };
    void load();
  }, [startDate, endDate]);

  const dateColumns = useMemo(() => {
    if (rows.length > 0) {
      return rows[0].days.map((day) => day.date);
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    const days: string[] = [];
    const cursor = new Date(start);
    while (cursor <= end) {
      days.push(formatDate(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    return days;
  }, [rows, startDate, endDate]);

  const departmentOptions = useMemo(() => (
    ['all', ...Array.from(new Set(rows.map((row) => row.department ?? 'Belirtilmedi')))]
  ), [rows]);

  const projectOptions = useMemo(() => {
    const names = new Set<string>();
    rows.forEach((row) => {
      row.days.forEach((day) => {
        if (day.projectName) {
          names.add(day.projectName);
        }
      });
    });
    return ['all', ...Array.from(names)];
  }, [rows]);

  const visibleRows = useMemo(() => rows.filter((row) => {
    const dept = row.department ?? 'Belirtilmedi';
    const departmentMatch = departmentFilter === 'all' || dept === departmentFilter;
    if (projectFilter === 'all') {
      return departmentMatch;
    }
    const hasProject = row.days.some((day) => day.projectName === projectFilter);
    return departmentMatch && hasProject;
  }), [rows, departmentFilter, projectFilter]);

  return (
    <div className="capacity-page-container">
      <header className="capacity-page-header">
        <h1>Capacity – People</h1>
        <p>Weekly view of team allocations and workload across ongoing projects.</p>
      </header>

      <div className="capacity-filter-bar">
        <label htmlFor="capacity-start-date">
          Baslangic
          <input
            id="capacity-start-date"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
          />
        </label>
        <label htmlFor="capacity-end-date">
          Bitis
          <input
            id="capacity-end-date"
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </label>
        <label htmlFor="capacity-department">
          Departman
          <select
            id="capacity-department"
            value={departmentFilter}
            onChange={(event) => setDepartmentFilter(event.target.value)}
          >
            {departmentOptions.map((option) => (
              <option key={option} value={option}>
                {option === 'all' ? 'Tum Departmanlar' : option}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="capacity-project">
          Proje
          <select
            id="capacity-project"
            value={projectFilter}
            onChange={(event) => setProjectFilter(event.target.value)}
          >
            {projectOptions.map((option) => (
              <option key={option} value={option}>
                {option === 'all' ? 'Tum Projeler' : option}
              </option>
            ))}
          </select>
        </label>
      </div>

      {isLoading && <div className="calendar-status-message">Veriler yukleniyor...</div>}
      {error && <div className="calendar-status-message error">{error}</div>}

      {!isLoading && !error && (
        <div className="capacity-grid-wrapper" role="region" aria-label="Personel kapasite tablosu">
          <table className="capacity-table">
            <thead>
              <tr>
                <th>Personel</th>
                {dateColumns.map((date) => {
                  const dateObj = new Date(date);
                  const dayLabel = dateObj.toLocaleDateString('tr-TR', {
                    weekday: 'short',
                    day: '2-digit',
                    month: 'short',
                  });
                  return <th key={date}>{dayLabel}</th>;
                })}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={row.personnelId}>
                  <td className="capacity-person-cell">
                    <div>{row.personName}</div>
                    <small>{row.department ?? 'Belirtilmedi'}</small>
                  </td>
                  {row.days.map((day) => (
                    <td key={`${row.personnelId}-${day.date}`} className="capacity-day-cell">
                      {(!day.projectName || day.load === 0) ? (
                        <span className="capacity-load-chip capacity-load-low">
                          Musait
                        </span>
                      ) : (
                        <div className={`capacity-load-chip ${getLoadClass(day.load)}`}>
                          <strong>{day.projectName}</strong>
                          <span>Yuk: {day.load}%</span>
                        </div>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={dateColumns.length + 1}>Gosterilecek kayit bulunamadi.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default CapacityPeoplePage;
