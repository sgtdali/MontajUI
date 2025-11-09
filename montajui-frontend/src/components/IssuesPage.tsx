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
import './IssuesPage.css';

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

  const getStatusClass = (status: IssueStatus) => {
    if (status === 'InProgress') {
      return 'status-in-progress';
    }
    return `status-${status.toLowerCase()}`;
  };

  return (
    <div className="issues-page-container">
      <header className="page-header">
        <h1>Issue Tracker</h1>
        <p>Open issues, risks and follow-up items across projects.</p>
        <div className="header-actions">
          <button type="button" className="calendar-primary-button" onClick={openModal}>
            Yeni Issue
          </button>
        </div>
      </header>

      <div className="filter-bar issues-filter-bar">
        <label htmlFor="issue-project">
          Proje
          <select
            id="issue-project"
            value={projectFilter}
            onChange={(event) => setProjectFilter(event.target.value)}
          >
            {projectOptions.map((project) => (
              <option key={project} value={project}>
                {project}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="issue-status">
          Durum
          <select
            id="issue-status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as IssueStatus | 'All')}
          >
            <option value="All">Tum Durumlar</option>
            {issueStatuses.map((status) => (
              <option key={status} value={status}>
                {renderStatusLabel(status)}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="issue-responsible">
          Sorumlu
          <input
            id="issue-responsible"
            type="text"
            value={responsibleFilter}
            onChange={(event) => setResponsibleFilter(event.target.value)}
            placeholder="Isim ara"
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
                <th>ID</th>
                <th>Proje</th>
                <th>Kategori</th>
                <th>Baslik</th>
                <th>Sorumlu</th>
                <th>Durum</th>
                <th>Termin</th>
              </tr>
            </thead>
            <tbody>
              {filteredIssues.map((issue) => (
                <tr key={issue.issueId}>
                  <td>{issue.issueId}</td>
                  <td>{issue.projectName}</td>
                  <td>{issue.category}</td>
                  <td>{issue.title}</td>
                  <td>{issue.responsible}</td>
                  <td>
                    <span className={`status-chip ${getStatusClass(issue.status)}`}>
                      {renderStatusLabel(issue.status)}
                    </span>
                  </td>
                  <td>{issue.dueDate}</td>
                </tr>
              ))}
              {filteredIssues.length === 0 && (
                <tr>
                  <td colSpan={7}>Gosterilecek issue bulunamadi.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title="Yeni Issue">
        <form className="issues-form" onSubmit={handleSaveIssue}>
          <label htmlFor="new-issue-project">
            Proje
            <select
              id="new-issue-project"
              name="projectName"
              value={newIssue.projectName}
              onChange={handleIssueChange}
            >
              {projectOptions.filter((project) => project !== 'Tum Projeler').map((project) => (
                <option key={project} value={project}>
                  {project}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor="new-issue-category">
            Kategori
            <select
              id="new-issue-category"
              name="category"
              value={newIssue.category}
              onChange={handleIssueChange}
            >
              {issueCategories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor="new-issue-title">
            Baslik
            <input
              id="new-issue-title"
              type="text"
              name="title"
              value={newIssue.title}
              onChange={handleIssueChange}
              required
            />
          </label>
          <label htmlFor="new-issue-description">
            Aciklama
            <textarea
              id="new-issue-description"
              name="description"
              value={newIssue.description}
              onChange={handleIssueChange}
              rows={3}
              required
            />
          </label>
          <label htmlFor="new-issue-responsible">
            Sorumlu
            <input
              id="new-issue-responsible"
              type="text"
              name="responsible"
              value={newIssue.responsible}
              onChange={handleIssueChange}
              required
            />
          </label>
          <label htmlFor="new-issue-status">
            Durum
            <select
              id="new-issue-status"
              name="status"
              value={newIssue.status}
              onChange={handleIssueChange}
            >
              {issueStatuses.map((status) => (
                <option key={status} value={status}>
                  {renderStatusLabel(status)}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor="new-issue-dueDate">
            Termin
            <input
              id="new-issue-dueDate"
              type="date"
              name="dueDate"
              value={newIssue.dueDate}
              onChange={handleIssueChange}
              required
            />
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

export default IssuesPage;
