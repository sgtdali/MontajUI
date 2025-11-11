import React, {
  useEffect,
  useMemo,
  useState,
} from 'react';
import Modal from './Modal';
import {
  createIssue,
  fetchIssues,
  type Issue,
  type IssueRequest,
  type IssueStatus,
} from '../api/operations';

const issueCategories = ['Technical', 'Supply', 'Customer', 'Internal'];
const issueStatuses: IssueStatus[] = ['Open', 'InProgress', 'Closed'];

const IssuesPage: React.FC = () => {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [projectFilter, setProjectFilter] = useState('Tum Projeler');
  const [statusFilter, setStatusFilter] = useState<IssueStatus | 'All'>('All');
  const [responsibleFilter, setResponsibleFilter] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setModalOpen] = useState(false);
  const [newIssue, setNewIssue] = useState<IssueRequest>({
    projectName: 'MRO-142',
    category: 'Technical',
    title: '',
    description: '',
    responsible: '',
    status: 'Open',
    dueDate: new Date().toISOString().slice(0, 10),
  });

  const loadIssues = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await fetchIssues({});
      setIssues(data);
    } catch (err) {
      console.error('Failed to fetch issues', err);
      setError('Issue listesi yuklenemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadIssues();
  }, []);

  const projectOptions = useMemo(
    () => ['Tum Projeler', ...Array.from(new Set(issues.map((issue) => issue.projectName)))],
    [issues],
  );

  const filteredIssues = useMemo(() => issues.filter((issue) => {
    const projectMatch = projectFilter === 'Tum Projeler' || issue.projectName === projectFilter;
    const statusMatch = statusFilter === 'All' || issue.status === statusFilter;
    const responsibleMatch = !responsibleFilter
      || issue.responsible.toLowerCase().includes(responsibleFilter.toLowerCase());
    return projectMatch && statusMatch && responsibleMatch;
  }), [issues, projectFilter, statusFilter, responsibleFilter]);

  const openModal = () => {
    setNewIssue({
      projectName: projectOptions[1] ?? 'MRO-142',
      category: 'Technical',
      title: '',
      description: '',
      responsible: '',
      status: 'Open',
      dueDate: new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const handleIssueChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setNewIssue((prev) => ({
      ...prev,
      [name]: name === 'status' ? (value as IssueStatus) : value,
    }));
  };

  const handleSaveIssue = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await createIssue(newIssue);
      setModalOpen(false);
      await loadIssues();
    } catch (err) {
      console.error('Failed to create issue', err);
      setError('Issue kaydedilemedi.');
    }
  };

  const renderStatusLabel = (status: IssueStatus) => {
    if (status === 'InProgress') {
      return 'In Progress';
    }
    if (status === 'Closed') {
      return 'Closed';
    }
    return 'Open';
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
  const statusChipClasses: Record<IssueStatus, string> = {
    Open: 'bg-red-100 text-red-700',
    InProgress: 'bg-amber-100 text-amber-800',
    Closed: 'bg-green-100 text-green-700',
  };

  return (
    <div className={containerClasses}>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header className={`${panelClasses} space-y-2`}>
          <h1 className="text-3xl font-semibold text-inventory-text-main">Issue Tracker</h1>
          <p className="text-sm text-inventory-text-muted">
            Open issues, risks and follow-up items across projects.
          </p>
          <div className="pt-2">
            <button type="button" className={primaryButtonClasses} onClick={openModal}>
              Yeni Issue
            </button>
          </div>
        </header>

        <div className={`${panelClasses} space-y-4`}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label htmlFor="issue-project-filter" className={labelClasses}>
              Proje
              <select
                id="issue-project-filter"
                value={projectFilter}
                onChange={(event) => setProjectFilter(event.target.value)}
                className={inputClasses}
              >
                {projectOptions.map((project) => (
                  <option key={project} value={project}>
                    {project}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="issue-status-filter" className={labelClasses}>
              Durum
              <select
                id="issue-status-filter"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as IssueStatus | 'All')}
                className={inputClasses}
              >
                <option value="All">Tum Durumlar</option>
                {issueStatuses.map((status) => (
                  <option key={status} value={status}>
                    {renderStatusLabel(status)}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="issue-responsible-filter" className={`${labelClasses} sm:col-span-2 lg:col-span-1`}>
              Sorumlu
              <input
                id="issue-responsible-filter"
                type="text"
                value={responsibleFilter}
                onChange={(event) => setResponsibleFilter(event.target.value)}
                placeholder="Isim ara"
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
            Issue listesi yukleniyor...
          </div>
        )}

        {!isLoading && !error && (
          <div className="overflow-hidden rounded-2xl border border-inventory-border-subtle bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-inventory-border-subtle text-sm">
                <thead className="bg-inventory-bg text-xs font-semibold uppercase tracking-wide text-inventory-text-muted">
                  <tr>
                    <th className="px-4 py-3 text-left">ID</th>
                    <th className="px-4 py-3 text-left">Proje</th>
                    <th className="px-4 py-3 text-left">Kategori</th>
                    <th className="px-4 py-3 text-left">Baslik</th>
                    <th className="px-4 py-3 text-left">Sorumlu</th>
                    <th className="px-4 py-3 text-left">Durum</th>
                    <th className="px-4 py-3 text-left">Termin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-inventory-border-subtle bg-white">
                  {filteredIssues.map((issue) => (
                    <tr key={issue.issueId}>
                      <td className="px-4 py-3">{issue.issueId}</td>
                      <td className="px-4 py-3">{issue.projectName}</td>
                      <td className="px-4 py-3">{issue.category}</td>
                      <td className="px-4 py-3">{issue.title}</td>
                      <td className="px-4 py-3">{issue.responsible}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex min-w-[84px] items-center justify-center rounded-full px-3 py-1 text-xs font-semibold ${statusChipClasses[issue.status]}`}
                        >
                          {renderStatusLabel(issue.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3">{issue.dueDate}</td>
                    </tr>
                  ))}
                  {filteredIssues.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-sm text-inventory-text-muted">
                        Gosterilecek issue bulunamadi.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title="Yeni Issue">
          <form className="flex flex-col gap-4" onSubmit={handleSaveIssue}>
            <label htmlFor="new-issue-project" className={labelClasses}>
              Proje
              <select
                id="new-issue-project"
                name="projectName"
                value={newIssue.projectName}
                onChange={handleIssueChange}
                className={inputClasses}
              >
                {projectOptions.filter((project) => project !== 'Tum Projeler').map((project) => (
                  <option key={project} value={project}>
                    {project}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="new-issue-category" className={labelClasses}>
              Kategori
              <select
                id="new-issue-category"
                name="category"
                value={newIssue.category}
                onChange={handleIssueChange}
                className={inputClasses}
              >
                {issueCategories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="new-issue-title" className={labelClasses}>
              Baslik
              <input
                id="new-issue-title"
                type="text"
                name="title"
                value={newIssue.title}
                onChange={handleIssueChange}
                required
                className={inputClasses}
              />
            </label>
            <label htmlFor="new-issue-description" className={labelClasses}>
              Aciklama
              <textarea
                id="new-issue-description"
                name="description"
                value={newIssue.description}
                onChange={handleIssueChange}
                rows={3}
                required
                className={`${inputClasses} min-h-[120px]`}
              />
            </label>
            <label htmlFor="new-issue-responsible" className={labelClasses}>
              Sorumlu
              <input
                id="new-issue-responsible"
                type="text"
                name="responsible"
                value={newIssue.responsible}
                onChange={handleIssueChange}
                required
                className={inputClasses}
              />
            </label>
            <label htmlFor="new-issue-status" className={labelClasses}>
              Durum
              <select
                id="new-issue-status"
                name="status"
                value={newIssue.status}
                onChange={handleIssueChange}
                className={inputClasses}
              >
                {issueStatuses.map((status) => (
                  <option key={status} value={status}>
                    {renderStatusLabel(status)}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="new-issue-dueDate" className={labelClasses}>
              Termin
              <input
                id="new-issue-dueDate"
                type="date"
                name="dueDate"
                value={newIssue.dueDate}
                onChange={handleIssueChange}
                required
                className={inputClasses}
              />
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

export default IssuesPage;

