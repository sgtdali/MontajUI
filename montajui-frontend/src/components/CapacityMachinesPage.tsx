import React, {
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  fetchMachineReservations,
  type MachineReservation,
} from '../api/operations';
import './CapacityPages.css';

const CapacityMachinesPage: React.FC = () => {
  const [reservations, setReservations] = useState<MachineReservation[]>([]);
  const [selectedMachine, setSelectedMachine] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await fetchMachineReservations();
        setReservations(data);
      } catch (err) {
        console.error('Failed to fetch machine reservations', err);
        setError('Makine rezervasyonlari yuklenemedi.');
      } finally {
        setIsLoading(false);
      }
    };
    void load();
  }, []);

  const machineOptions = useMemo(
    () => Array.from(new Set(reservations.map((item) => item.machineName))),
    [reservations],
  );

  useEffect(() => {
    if (!selectedMachine && machineOptions.length > 0) {
      setSelectedMachine(machineOptions[0]);
    }
  }, [machineOptions, selectedMachine]);

  const locationOptions = useMemo(
    () => ['all', ...Array.from(new Set(reservations.map((item) => item.location ?? 'Belirtilmedi')))],
    [reservations],
  );

  const visibleReservations = useMemo(() => reservations.filter((item) => {
    const machineMatch = !selectedMachine || item.machineName === selectedMachine;
    const locationMatch = locationFilter === 'all'
      || (item.location ?? 'Belirtilmedi') === locationFilter;
    return machineMatch && locationMatch;
  }), [reservations, selectedMachine, locationFilter]);

  return (
    <div className="capacity-page-container">
      <header className="capacity-page-header">
        <h1>Capacity – Machines</h1>
        <p>Track how shared machines and lines are reserved across projects.</p>
      </header>

      <div className="capacity-filter-bar">
        <label htmlFor="machine-select">
          Makine / Hat
          <select
            id="machine-select"
            value={selectedMachine}
            onChange={(event) => setSelectedMachine(event.target.value)}
          >
            {machineOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="machine-location-select">
          Lokasyon
          <select
            id="machine-location-select"
            value={locationFilter}
            onChange={(event) => setLocationFilter(event.target.value)}
          >
            {locationOptions.map((location) => (
              <option key={location} value={location}>
                {location === 'all' ? 'Tum Lokasyonlar' : location}
              </option>
            ))}
          </select>
        </label>
      </div>

      {isLoading && <div className="calendar-status-message">Veriler yukleniyor...</div>}
      {error && <div className="calendar-status-message error">{error}</div>}

      {!isLoading && !error && (
        <div className="capacity-grid-wrapper">
          <table className="capacity-machine-table">
            <thead>
              <tr>
                <th>Proje</th>
                <th>Lokasyon</th>
                <th>Baslangic</th>
                <th>Bitis</th>
                <th>Süre</th>
              </tr>
            </thead>
            <tbody>
              {visibleReservations.map((reservation) => {
                const start = new Date(reservation.startDate);
                const end = new Date(reservation.endDate);
                const duration = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);
                return (
                  <tr key={reservation.machineReservationId}>
                    <td>{reservation.projectName}</td>
                    <td>{reservation.location ?? 'Belirtilmedi'}</td>
                    <td>{reservation.startDate}</td>
                    <td>{reservation.endDate}</td>
                    <td>{duration} gun</td>
                  </tr>
                );
              })}
              {visibleReservations.length === 0 && (
                <tr>
                  <td colSpan={5}>Secili kriterlere gore kayit bulunamadi.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default CapacityMachinesPage;
