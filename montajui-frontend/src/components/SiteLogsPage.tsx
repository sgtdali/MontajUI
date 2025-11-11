import React, { useEffect, useMemo, useState } from 'react';
import Modal from './Modal';
import {
  createSiteLog,
  fetchSiteLogs,
  type SiteLog,
  type SiteLogRequest,
} from '../api/operations';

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

  const containerClasses = 'min-h-screen bg-inventory-bg px-4 py-10 sm:px-6 lg:px-10';
  const panelClasses =
    'rounded-2xl border border-inventory-border-subtle bg-white/90 p-6 shadow-sm backdrop-blur';
  const labelClasses = 'flex flex-col gap-2 text-xs font-semibold uppercase tracking-wide text-inventory-text-muted';
  const inputClasses =
    'w-full rounded-lg border border-inventory-border-subtle bg-white px-3 py-3 text-sm text-inventory-text-main outline-none transition focus:border-inventory-primary focus:ring-2 focus:ring-inventory-primary/50';
  const primaryButtonClasses =
    'inline-flex items-center justify-center rounded-lg bg-inventory-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900';
  const secondaryButtonClasses =
    'inline-flex items-center justify-center rounded-lg border border-inventory-border-strong px-4 py-2.5 text-sm font-semibold text-inventory-text-main shadow-sm transition hover:bg-inventory-bg/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-inventory-border-strong';

  return (
    <div className={containerClasses}>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header className={`${panelClasses} space-y-2`}>
          <h1 className="text-3xl font-semibold text-inventory-text-main">Site Logs</h1>
          <p className="text-sm text-inventory-text-muted">
            Daily site reports for each project / location.
          </p>
          <div className="pt-2">
            <button type="button" className={primaryButtonClasses} onClick={openModal}>
              Yeni Log
            </button>
          </div>
        </header>

        <div className={`${panelClasses} space-y-4`}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label htmlFor="site-log-project" className={labelClasses}>
              Proje
              <select
                id="site-log-project"
                value={projectFilter}
                onChange={(event) => setProjectFilter(event.target.value)}
                className={inputClasses}
              >
                {projectOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="site-log-location" className={labelClasses}>
              Lokasyon
              <select
                id="site-log-location"
                value={locationFilter}
                onChange={(event) => setLocationFilter(event.target.value)}
                className={inputClasses}
              >
                {locationOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="site-log-start" className={labelClasses}>
              Baslangic
              <input
                id="site-log-start"
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                className={inputClasses}
              />
            </label>

            <label htmlFor="site-log-end" className={labelClasses}>
              Bitis
              <input
                id="site-log-end"
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                className={inputClasses}
              />
            </label>
          </div>
        </div>

        {error && (
          <div
            className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-medium text-red-600"
            role="alert"
          >
            {error}
          </div>
        )}

        {isLoading && (
          <div className={`${panelClasses} text-center text-sm text-inventory-text-muted`}>
            Site loglari yukleniyor...
          </div>
        )}

        {!isLoading && !error && (
          <div className="overflow-hidden rounded-2xl border border-inventory-border-subtle bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-inventory-border-subtle text-sm">
                <thead className="bg-inventory-bg text-xs font-semibold uppercase tracking-wide text-inventory-text-muted">
                  <tr>
                    <th className="px-4 py-3 text-left">Tarih</th>
                    <th className="px-4 py-3 text-left">Proje</th>
                    <th className="px-4 py-3 text-left">Lokasyon</th>
                    <th className="px-4 py-3 text-left">Sorumlu</th>
                    <th className="px-4 py-3 text-left">Ozet</th>
                    <th className="px-4 py-3 text-left">Kritik?</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-inventory-border-subtle bg-white">
                  {filteredLogs.map((log) => (
                    <tr key={log.siteLogId}>
                      <td className="px-4 py-3">{log.date}</td>
                      <td className="px-4 py-3">{log.projectName}</td>
                      <td className="px-4 py-3">{log.location ?? '-'}</td>
                      <td className="px-4 py-3">{log.siteManager ?? '-'}</td>
                      <td className="px-4 py-3">{log.summary}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex min-w-[64px] items-center justify-center rounded-full px-3 py-1 text-xs font-semibold ${
                            log.hasCriticalIssues ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {log.hasCriticalIssues ? 'Evet' : 'Hayir'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredLogs.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-sm text-inventory-text-muted">
                        Bu filtreler icin kayit bulunamadi.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title="Yeni Site Logu">
          <form className="flex flex-col gap-4" onSubmit={handleSaveLog}>
            <label htmlFor="new-log-date" className={labelClasses}>
              Tarih
              <input
                id="new-log-date"
                type="date"
                name="date"
                value={newLog.date}
                onChange={handleNewLogChange}
                required
                className={inputClasses}
              />
            </label>
            <label htmlFor="new-log-project" className={labelClasses}>
              Proje
              <select
                id="new-log-project"
                name="projectName"
                value={newLog.projectName}
                onChange={handleNewLogChange}
                className={inputClasses}
              >
                {projectOptions.filter((option) => option !== 'Tum Projeler').map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="new-log-location" className={labelClasses}>
              Lokasyon
              <select
                id="new-log-location"
                name="location"
                value={newLog.location}
                onChange={handleNewLogChange}
                className={inputClasses}
              >
                {locationOptions.filter((option) => option !== 'Tum Lokasyonlar').map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="new-log-manager" className={labelClasses}>
              Saha Sorumlusu
              <input
                id="new-log-manager"
                type="text"
                name="siteManager"
                value={newLog.siteManager ?? ''}
                onChange={handleNewLogChange}
                required
                className={inputClasses}
              />
            </label>
            <label htmlFor="new-log-summary" className={labelClasses}>
              Ozet
              <textarea
                id="new-log-summary"
                name="summary"
                value={newLog.summary}
                onChange={handleNewLogChange}
                rows={3}
                required
                className={`${inputClasses} min-h-[120px]`}
              />
            </label>
            <label
              htmlFor="new-log-critical"
              className="flex items-center gap-3 text-sm font-semibold text-inventory-text-main"
            >
              <input
                id="new-log-critical"
                type="checkbox"
                name="hasCriticalIssues"
                checked={newLog.hasCriticalIssues}
                onChange={handleNewLogChange}
                className="h-4 w-4 rounded border-inventory-border-subtle text-inventory-primary focus:ring-inventory-primary"
              />
              Kritik sorun var
            </label>
            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-end">
              <button type="button" className={secondaryButtonClasses} onClick={() => setModalOpen(false)}>
                Iptal
              </button>
              <button type="submit" className={primaryButtonClasses}>
                Kaydet
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
};

export default SiteLogsPage;
