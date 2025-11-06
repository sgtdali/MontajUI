import React, { useMemo } from 'react';
import PersonnelFilterBar from './PersonnelFilterBar';
import { usePersonnelFilters } from '../../context/PersonnelFiltersContext';
import { usePersonnelReports } from '../../hooks/usePersonnelData';

const PersonnelReportsView: React.FC = () => {
  const { filters } = usePersonnelFilters();

  const query = useMemo(
    () => ({
      startDate: filters.startDate,
      endDate: filters.endDate,
    }),
    [filters.endDate, filters.startDate],
  );

  const {
    data: report,
    isLoading,
    error,
    reload,
  } = usePersonnelReports(query);

  const exportReport = () => {
    if (!report) {
      return;
    }
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'personel_raporu.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const maxLeave = useMemo(() => {
    if (!report || report.departmentLeave.length === 0) {
      return 0;
    }
    return Math.max(...report.departmentLeave.map((item) => item.totalLeaveDays));
  }, [report]);

  const maxCapacity = useMemo(() => {
    if (!report || report.capacity.length === 0) {
      return 0;
    }
    return Math.max(...report.capacity.map((item) => item.occupiedDays + item.availableDays));
  }, [report]);

  return (
    <div className="personnel-reports-view">
      <PersonnelFilterBar departments={[]} compact />

      <div className="reports-toolbar">
        <div />
        <div className="list-actions">
          <button
            type="button"
            className="calendar-secondary-button"
            onClick={() => void reload()}
          >
            Yenile
          </button>
          <button
            type="button"
            className="calendar-primary-button"
            onClick={exportReport}
            disabled={!report}
          >
            JSON indir
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="calendar-status-message">Raporlar yukleniyor...</div>
      )}

      {error && (
        <div className="calendar-status-message error">{error}</div>
      )}

      {report && (
        <div className="reports-grid">
          <section className="report-card">
            <h3>Departmanlara Gore Izin Dagilimi</h3>
            <ul className="bar-list">
              {report.departmentLeave.map((item) => {
                const percentage = maxLeave > 0 ? (item.totalLeaveDays / maxLeave) * 100 : 0;
                return (
                  <li key={item.department}>
                    <div className="bar-label">
                      <span>{item.department}</span>
                      <strong>{item.totalLeaveDays}</strong>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${percentage}%` }} />
                    </div>
                    <div className="bar-breakdown">
                      <span>Yillik: {item.annualLeaveDays}</span>
                      <span>Mazeret: {item.excuseLeaveDays}</span>
                      <span>Hastalik: {item.sickLeaveDays}</span>
                    </div>
                  </li>
                );
              })}
              {report.departmentLeave.length === 0 && <li>Veri bulunmuyor.</li>}
            </ul>
          </section>

          <section className="report-card">
            <h3>Proje Bazli Gorevlendirme Gunleri</h3>
            <table>
              <thead>
                <tr>
                  <th>Proje</th>
                  <th>Lokasyon</th>
                  <th>Gun</th>
                </tr>
              </thead>
              <tbody>
                {report.projectAssignments.map((item) => (
                  <tr key={`${item.projectName}-${item.location}-${item.projectCode}`}>
                    <td>{item.projectName ?? item.projectCode ?? 'Belirtilmemis'}</td>
                    <td>{item.location ?? '-'}</td>
                    <td>{item.assignmentDays}</td>
                  </tr>
                ))}
                {report.projectAssignments.length === 0 && (
                  <tr>
                    <td colSpan={3}>Veri bulunmuyor.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>

          <section className="report-card wide">
            <h3>Aylik Trendler</h3>
            <table className="trend-table">
              <thead>
                <tr>
                  <th>Ay</th>
                  <th>Kapasite (Gun)</th>
                  <th>Yillik Izin</th>
                  <th>Mazeret/Idari</th>
                  <th>Hastalik</th>
                  <th>Gorevlendirme</th>
                  <th>Egitim</th>
                  <th>Kalan Kapasite</th>
                </tr>
              </thead>
              <tbody>
                {report.monthlyTrends.map((item) => (
                  <tr key={item.monthKey}>
                    <td>{item.monthKey}</td>
                    <td>{item.totalCapacityDays}</td>
                    <td>{item.annualLeaveDays}</td>
                    <td>{item.administrativeDays}</td>
                    <td>{item.sickLeaveDays}</td>
                    <td>{item.assignmentDays}</td>
                    <td>{item.trainingDays}</td>
                    <td>{item.availableDays}</td>
                  </tr>
                ))}
                {report.monthlyTrends.length === 0 && (
                  <tr>
                    <td colSpan={8}>Trend verisi bulunmuyor.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>

          <section className="report-card">
            <h3>Departman Kapasitesi</h3>
            <ul className="bar-list">
              {report.capacity.map((item) => {
                const total = item.occupiedDays + item.availableDays;
                const occupiedPercent = maxCapacity > 0 ? (item.occupiedDays / maxCapacity) * 100 : 0;
                const availablePercent = maxCapacity > 0 ? (item.availableDays / maxCapacity) * 100 : 0;
                return (
                  <li key={item.department}>
                    <div className="bar-label">
                      <span>
                        {item.department}
                        {' '}
                        (
                        {item.headcount}
                        kisi)
                      </span>
                      <strong>{total}</strong>
                    </div>
                    <div className="bar-track dual">
                      <div className="bar-fill occupied" style={{ width: `${occupiedPercent}%` }} />
                      <div className="bar-fill available" style={{ width: `${availablePercent}%` }} />
                    </div>
                    <div className="bar-breakdown">
                      <span>Aktif: {item.occupiedDays}</span>
                      <span>Uygun: {item.availableDays}</span>
                    </div>
                  </li>
                );
              })}
              {report.capacity.length === 0 && <li>Veri bulunmuyor.</li>}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
};

export default PersonnelReportsView;
