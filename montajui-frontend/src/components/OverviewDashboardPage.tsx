import React, { useEffect, useState } from 'react';
import {
  fetchManagementOverview,
  type CriticalLog,
  type IssueBreakdown,
  type ManagementOverview,
  type ProjectKpi,
  type ProjectPeople,
  type SummaryMetric,
} from '../api/operations';
import './OverviewDashboardPage.css';

const OverviewDashboardPage: React.FC = () => {
  const [overview, setOverview] = useState<ManagementOverview | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await fetchManagementOverview();
        setOverview(data);
      } catch (err) {
        console.error('Failed to fetch management overview', err);
        setError('Overview verileri yuklenemedi.');
      } finally {
        setIsLoading(false);
      }
    };
    void load();
  }, []);

  const totalIssueCount = overview?.issueBreakdown.reduce((sum, item) => sum + item.count, 0) ?? 0;
  const peopleMax = Math.max(...(overview?.peoplePerProject.map((item) => item.people) ?? [1]));

  const renderBar = (project: ProjectPeople) => (
    <div key={project.project} className="bar-row">
      <span>{project.project}</span>
      <div className="bar-track">
        <div
          className="bar-fill"
          style={{ width: `${(project.people / peopleMax) * 100}%` }}
        >
          {project.people}
        </div>
      </div>
    </div>
  );

  const statusColors: Record<string, string> = {
    Open: '#f97316',
    InProgress: '#facc15',
    Closed: '#4ade80',
  };

  const renderIssueBreakdown = (item: IssueBreakdown) => (
    <div key={item.status} className="issue-legend-row">
      <span className="legend-dot" style={{ backgroundColor: statusColors[item.status] ?? '#94a3b8' }} />
      <span>{item.status}</span>
      <strong>
        {item.count}
        {' '}
        (
        {totalIssueCount > 0 ? Math.round((item.count / totalIssueCount) * 100) : 0}
        %)
      </strong>
    </div>
  );

  const renderMetric = (metric: SummaryMetric) => (
    <article key={metric.label} className="metric-card">
      <span>{metric.label}</span>
      <strong>{metric.value}</strong>
    </article>
  );

  const renderTopProject = (project: ProjectKpi) => (
    <tr key={project.projectName}>
      <td>{project.projectName}</td>
      <td>{project.peopleCount}</td>
      <td>{project.machinesCount}</td>
      <td>{project.openIssues}</td>
    </tr>
  );

  const renderCriticalLog = (log: CriticalLog) => (
    <li key={log.siteLogId}>
      <div>
        <strong>{log.projectName}</strong>
        <span>{log.location ?? '-'}</span>
      </div>
      <p>{log.summary}</p>
      <small>{log.date}</small>
    </li>
  );

  return (
    <div className="overview-container">
      <header className="page-header">
        <h1>Management Overview</h1>
        <p>High-level summary of projects, resources and operational health.</p>
      </header>

      {isLoading && <div className="calendar-status-message">Veriler yukleniyor...</div>}
      {error && <div className="calendar-status-message error">{error}</div>}

      {!isLoading && !error && overview && (
        <>
          <section className="overview-metrics-grid">
            {overview.metrics.map(renderMetric)}
          </section>

          <section className="overview-charts">
            <div className="chart-card">
              <header>
                <h3>People per Project</h3>
                <span>On-site &amp; remote allocations</span>
              </header>
              <div className="bar-chart">
                {overview.peoplePerProject.map(renderBar)}
                {overview.peoplePerProject.length === 0 && <p>Veri yok.</p>}
              </div>
            </div>

            <div className="chart-card">
              <header>
                <h3>Issues by Status</h3>
                <span>All active projects</span>
              </header>
              <div className="issue-legend">
                {overview.issueBreakdown.map(renderIssueBreakdown)}
                {overview.issueBreakdown.length === 0 && <p>Veri yok.</p>}
              </div>
            </div>
          </section>

          <section className="overview-lists">
            <div className="list-card">
              <header>
                <h3>Top Projects by Load</h3>
                <span>People vs machines vs open issues</span>
              </header>
              <table>
                <thead>
                  <tr>
                    <th>Proje</th>
                    <th>Personel</th>
                    <th>Makine</th>
                    <th>Acik Issue</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.topProjects.map(renderTopProject)}
                  {overview.topProjects.length === 0 && (
                    <tr>
                      <td colSpan={4}>Veri yok.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="list-card">
              <header>
                <h3>Recent Critical Site Logs</h3>
                <span>Flagged items in the last 48 hours</span>
              </header>
              <ul className="critical-log-list">
                {overview.criticalLogs.map(renderCriticalLog)}
                {overview.criticalLogs.length === 0 && <li>Veri yok.</li>}
              </ul>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default OverviewDashboardPage;
