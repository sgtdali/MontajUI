import React, {
  useEffect,
  useMemo,
  useState,
} from 'react';
import Modal from './Modal';
import {
  createSiteLog,
  fetchSiteLogs,
  type SiteLog,
  type SiteLogRequest,
} from '../api/operations';
import './SiteLogsPage.css';

const SiteLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<SiteLog[]>([]);
  const [projectFilter, setProjectFilter] = useState('Tum Projeler');
  const [locationFilter, setLocationFilter] = useState('Tum Lokasyonlar');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setModalOpen] = useState(false);
  const [newLog, setNewLog] = useState<SiteLogRequest>({
    date: new Date().toISOString().slice(0, 10),
    projectName: 'MRO-142',
    location: 'TR – Fabrika',
    siteManager: '',
    summary: '',
    hasCriticalIssues: false,
  });

  const loadLogs = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await fetchSiteLogs({});
      setLogs(data);
    } catch (err) {
      console.error('Failed to fetch site logs', err);
      setError('Site loglari yuklenemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadLogs();
  }, []);

  const projectOptions = useMemo(
    () => ['Tum Projeler', ...Array.from(new Set(logs.map((log) => log.projectName)))],
    [logs],
  );

  const locationOptions = useMemo(
    () => ['Tum Lokasyonlar', ...Array.from(new Set(logs.map((log) => log.location ?? 'Belirtilmedi')))],
    [logs],
  );

  const filteredLogs = useMemo(() => logs.filter((log) => {
    const projectMatch = projectFilter === 'Tum Projeler' || log.projectName === projectFilter;
    const locationMatch = locationFilter === 'Tum Lokasyonlar' || (log.location ?? 'Belirtilmedi') === locationFilter;
    const startOk = !startDate || log.date >= startDate;
    const endOk = !endDate || log.date <= endDate;
    return projectMatch && locationMatch && startOk && endOk;
  }), [logs, projectFilter, locationFilter, startDate, endDate]);

  const openModal = () => {
    setNewLog({
      date: new Date().toISOString().slice(0, 10),
      projectName: projectOptions[1] ?? 'MRO-142',
      location: 'TR – Fabrika',
      siteManager: '',
      summary: '',
      hasCriticalIssues: false,
    });
    setModalOpen(true);
  };

  const handleNewLogChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = event.target;
    const nextValue = type === 'checkbox'
      ? (event.target as HTMLInputElement).checked
      : value;
    setNewLog((prev) => ({
      ...prev,
      [name]: nextValue,
    }));
  };

  const handleSaveLog = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await createSiteLog(newLog);
      setModalOpen(false);
      await loadLogs();
    } catch (err) {
      console.error('Failed to create site log', err);
      setError('Yeni log kaydedilemedi.');
    }
  };

  return (
    <div className="site-logs-container">
      <header className="page-header">
        <h1>Site Logs</h1>
        <p>Daily site reports for each project / location.</p>
        <div className="header-actions">
          <button type="button" className="calendar-primary-button" onClick={openModal}>
            Yeni Log
          </button>
        </div>
      </header>

      <div className="filter-bar site-logs-filter">
        <label htmlFor="site-log-project">
          Proje
          <select
            id="site-log-project"
            value={projectFilter}
            onChange={(event) => setProjectFilter(event.target.value)}
          >
            {projectOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="site-log-location">
          Lokasyon
          <select
            id="site-log-location"
            value={locationFilter}
            onChange={(event) => setLocationFilter(event.target.value)}
          >
            {locationOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="site-log-start">
          Baslangic
          <input
            id="site-log-start"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
          />
        </label>
        <label htmlFor="site-log-end">
          Bitis
          <input
            id="site-log-end"
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </label>
      </div>

      {isLoading && <div className="calendar-status-message">Veriler yukleniyor...</div>}
      {error && <div className="calendar-status-message error">{error}</div>}

      {!isLoading && !error && (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Tarih</th>
                <th>Proje</th>
                <th>Lokasyon</th>
                <th>Sorumlu</th>
                <th>Ozet</th>
                <th>Kritik?</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => (
                <tr key={log.siteLogId}>
                  <td>{log.date}</td>
                  <td>{log.projectName}</td>
                  <td>{log.location ?? '-'}</td>
                  <td>{log.siteManager ?? '-'}</td>
                  <td>{log.summary}</td>
                  <td>
                    <span className={log.hasCriticalIssues ? 'status-chip danger' : 'status-chip success'}>
                      {log.hasCriticalIssues ? 'Evet' : 'Hayir'}
                    </span>
                  </td>
                </tr>
              ))}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={6}>Bu filtreler icin kayit bulunamadi.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title="Yeni Site Logu">
        <form className="site-log-form" onSubmit={handleSaveLog}>
          <label htmlFor="new-log-date">
            Tarih
            <input
              id="new-log-date"
              type="date"
              name="date"
              value={newLog.date}
              onChange={handleNewLogChange}
              required
            />
          </label>
          <label htmlFor="new-log-project">
            Proje
            <select
              id="new-log-project"
              name="projectName"
              value={newLog.projectName}
              onChange={handleNewLogChange}
            >
              {projectOptions.filter((option) => option !== 'Tum Projeler').map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor="new-log-location">
            Lokasyon
            <select
              id="new-log-location"
              name="location"
              value={newLog.location}
              onChange={handleNewLogChange}
            >
              {locationOptions.filter((option) => option !== 'Tum Lokasyonlar').map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor="new-log-manager">
            Saha Sorumlusu
            <input
              id="new-log-manager"
              type="text"
              name="siteManager"
              value={newLog.siteManager ?? ''}
              onChange={handleNewLogChange}
              required
            />
          </label>
          <label htmlFor="new-log-summary">
            Ozet
            <textarea
              id="new-log-summary"
              name="summary"
              value={newLog.summary}
              onChange={handleNewLogChange}
              rows={3}
              required
            />
          </label>
          <label htmlFor="new-log-critical" className="checkbox-field">
            <input
              id="new-log-critical"
              type="checkbox"
              name="hasCriticalIssues"
              checked={newLog.hasCriticalIssues}
              onChange={handleNewLogChange}
            />
            Kritik sorun var
          </label>
          <div className="form-actions">
            <button type="button" className="calendar-secondary-button" onClick={() => setModalOpen(false)}>
              Iptal
            </button>
            <button type="submit" className="calendar-primary-button">
              Kaydet
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SiteLogsPage;
