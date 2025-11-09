import React, {
  useEffect,
  useMemo,
} from 'react';
import { useParams } from 'react-router-dom';
import { usePersonnelFilters } from '../../context/PersonnelFiltersContext';
import { useDailyStatuses, usePersonnelDetail } from '../../hooks/usePersonnelData';
import {
  PERSONNEL_STATUS_COLORS,
  PERSONNEL_STATUS_LABELS,
  type DailyStatusRecord,
} from '../../types/personnel';

const toISODate = (input: string | undefined) => {
  if (!input) {
    return '';
  }
  return input.slice(0, 10);
};

const buildDateRange = (startDate?: string, endDate?: string) => {
  if (!startDate || !endDate) {
    return [];
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return [];
  }

  const days: string[] = [];
  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);

  while (cursor <= end) {
    days.push(cursor.toISOString().slice(0, 10));
    cursor.setDate(cursor.getDate() + 1);
  }

  return days;
};

type AssignmentSegment = {
  project: string;
  location?: string | null;
  start: string;
  end: string;
  days: number;
};

const buildAssignments = (records: DailyStatusRecord[]): AssignmentSegment[] => {
  const assignments = records
    .filter((record) => record.statusType === 'Assignment')
    .sort((a, b) => a.date.localeCompare(b.date));

  if (assignments.length === 0) {
    return [];
  }

  const segments: AssignmentSegment[] = [];
  let current: AssignmentSegment | null = null;

  assignments.forEach((record) => {
    const project = record.projectName ?? record.projectCode ?? 'Belirtilmemis Proje';
    if (
      current &&
      current.project === project &&
      current.location === record.location &&
      new Date(record.date).getTime() - new Date(current.end).getTime() === 24 * 60 * 60 * 1000
    ) {
      current.end = record.date;
      current.days += 1;
    } else {
      if (current) {
        segments.push(current);
      }
      current = {
        project,
        location: record.location,
        start: record.date,
        end: record.date,
        days: 1,
      };
    }
  });

  if (current) {
    segments.push(current);
  }

  return segments;
};

type PersonnelProfileViewProps = {
  personnelId?: number | null;
};

const PersonnelProfileView: React.FC<PersonnelProfileViewProps> = ({ personnelId: propPersonnelId }) => {
  const params = useParams<{ personnelId: string }>();
  const routePersonnelId = params.personnelId ? Number(params.personnelId) : null;
  const personnelId = propPersonnelId ?? routePersonnelId;
  const {
    filters,
    setSelectedPersonnel,
  } = usePersonnelFilters();

  useEffect(() => {
    if (personnelId) {
      setSelectedPersonnel([personnelId]);
    }
  }, [personnelId, setSelectedPersonnel]);

  const {
    data: detail,
    isLoading,
    error,
    reload,
  } = usePersonnelDetail(personnelId);

  const statusesQuery = useMemo(() => {
    if (!personnelId || !filters.startDate || !filters.endDate) {
      return null;
    }
    return {
      startDate: filters.startDate,
      endDate: filters.endDate,
      personnelIds: [personnelId],
    };
  }, [filters.endDate, filters.startDate, personnelId]);

  const {
    data: statusData,
    isLoading: isStatusLoading,
    error: statusError,
    reload: reloadStatuses,
  } = useDailyStatuses(statusesQuery);

  const dateRange = useMemo(
    () => buildDateRange(filters.startDate, filters.endDate),
    [filters.endDate, filters.startDate],
  );

  const statusMap = useMemo(() => {
    const map = new Map<string, DailyStatusRecord>();
    if (!statusData) {
      return map;
    }
    statusData.forEach((record) => {
      map.set(record.date, record);
    });
    return map;
  }, [statusData]);

  const assignmentSegments = useMemo(
    () => (statusData ? buildAssignments(statusData) : []),
    [statusData],
  );

  const leaveSummary = useMemo(() => {
    if (!statusData) {
      return {
        AnnualLeave: 0,
        ExcuseLeave: 0,
        SickLeave: 0,
        AdministrativeLeave: 0,
      };
    }
    return statusData.reduce(
      (acc, record) => {
        if (record.statusType in acc) {
          acc[record.statusType as keyof typeof acc] += 1;
        }
        return acc;
      },
      {
        AnnualLeave: 0,
        ExcuseLeave: 0,
        SickLeave: 0,
        AdministrativeLeave: 0,
      },
    );
  }, [statusData]);

  if (!personnelId) {
    return (
      <div className="personnel-profile-view">
        <div className="calendar-status-message">
          Profil goruntulenecek personel secilmedi.
        </div>
      </div>
    );
  }

  return (
    <div className="personnel-profile-view">
      <div className="profile-header">
        <div>
          <h2>{detail?.fullName ?? 'Personel Profili'}</h2>
          <p>
            Departman:
            {' '}
            {detail?.department ?? 'Belirtilmedi'}
            {' · '}
            Rol:
            {' '}
            {detail?.role ?? 'Belirtilmedi'}
          </p>
          <p>
            Mevcut Durum:
            {' '}
            {detail?.employmentStatus ?? 'Bilinmiyor'}
            {' · '}
            Lokasyon:
            {' '}
            {detail?.primaryLocation ?? 'Bilgi yok'}
          </p>
        </div>
        <div className="profile-actions">
          <button
            type="button"
            className="calendar-secondary-button"
            onClick={() => void reload()}
          >
            Bilgiyi Yenile
          </button>
          <button
            type="button"
            className="calendar-secondary-button"
            onClick={() => void reloadStatuses()}
          >
            Takvimi Yenile
          </button>
        </div>
      </div>

      {(isLoading || isStatusLoading) && (
        <div className="calendar-status-message">Profil verileri yukleniyor...</div>
      )}

      {(error || statusError) && (
        <div className="calendar-status-message error">
          {error ?? statusError}
        </div>
      )}

      {detail && (
        <section className="profile-sections">
          <div className="profile-card">
            <h3>Bilgiler</h3>
            <dl>
              <div>
                <dt>Departman</dt>
                <dd>{detail.department ?? '-'}</dd>
              </div>
              <div>
                <dt>Rol / Pozisyon</dt>
                <dd>{detail.role ?? '-'}</dd>
              </div>
              <div>
                <dt>Ekip / Proje</dt>
                <dd>{detail.teamOrProject ?? '-'}</dd>
              </div>
              <div>
                <dt>Aktif Proje</dt>
                <dd>{detail.latestAssignment?.projectName ?? detail.currentProject ?? '-'}</dd>
              </div>
              <div>
                <dt>Lokasyon</dt>
                <dd>{detail.primaryLocation ?? '-'}</dd>
              </div>
              <div>
                <dt>Yetenekler</dt>
                <dd>{detail.skills ?? 'Belirtilmemis'}</dd>
              </div>
              <div>
                <dt>Notlar</dt>
                <dd>{detail.notes ?? 'Not bulunmuyor.'}</dd>
              </div>
            </dl>
          </div>

          <div className="profile-card">
            <h3>Durum Ozetleri</h3>
            <ul className="profile-stats">
              <li>
                <span>Yillik Izin</span>
                <strong>{leaveSummary.AnnualLeave}</strong>
              </li>
              <li>
                <span>Mazeret</span>
                <strong>{leaveSummary.ExcuseLeave}</strong>
              </li>
              <li>
                <span>Hastalik</span>
                <strong>{leaveSummary.SickLeave}</strong>
              </li>
              <li>
                <span>Idari</span>
                <strong>{leaveSummary.AdministrativeLeave}</strong>
              </li>
            </ul>
          </div>
        </section>
      )}

      {dateRange.length > 0 && (
        <section className="profile-calendar">
          <h3>
            Takvim (
            {toISODate(filters.startDate)}
            {' '}
            -
            {' '}
            {toISODate(filters.endDate)}
            )
          </h3>
          <div className="heatmap-grid">
            {dateRange.map((date) => {
              const record = statusMap.get(date);
              const type = record?.statusType ?? 'Normal';
              return (
                <div
                  key={date}
                  className="heatmap-cell"
                  style={{ backgroundColor: PERSONNEL_STATUS_COLORS[type] }}
                  title={`${date} · ${PERSONNEL_STATUS_LABELS[type]}`}
                />
              );
            })}
          </div>
        </section>
      )}

      {assignmentSegments.length > 0 && (
        <section className="profile-assignments">
          <h3>Proje Gecmisi</h3>
          <table>
            <thead>
              <tr>
                <th>Proje</th>
                <th>Lokasyon</th>
                <th>Baslangic</th>
                <th>Bitis</th>
                <th>Gun</th>
              </tr>
            </thead>
            <tbody>
              {assignmentSegments.map((segment) => (
                <tr key={`${segment.project}-${segment.start}-${segment.end}`}>
                  <td>{segment.project}</td>
                  <td>{segment.location ?? '-'}</td>
                  <td>{segment.start}</td>
                  <td>{segment.end}</td>
                  <td>{segment.days}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
};

export default PersonnelProfileView;
