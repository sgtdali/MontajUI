import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { usePersonnelFilters } from '../../context/PersonnelFiltersContext';

type PersonnelLayoutProps = {
  children: React.ReactNode;
};

const PersonnelLayout: React.FC<PersonnelLayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { filters } = usePersonnelFilters();

  const hasSelection = filters.selectedPersonnelIds.length > 0;
  const singleSelection = filters.selectedPersonnelIds.length === 1 ? filters.selectedPersonnelIds[0] : null;

  const goHome = () => {
    navigate('/home');
  };

  const handleProfileNav = () => {
    if (singleSelection) {
      navigate(`/personnel/profile/${singleSelection}`);
    }
  };

  return (
    <div className="personnel-module">
      <header className="personnel-module-header">
        <div>
          <h1>Personel Yonetimi</h1>
          <p>
            Izinleri, gorevlendirmeleri ve calisma durumlarini tek ekrandan izleyin. Filtreler tum alt
            ekranlarda paylasilir.
          </p>
        </div>
        <div className="personnel-header-actions">
          <button type="button" className="calendar-secondary-button" onClick={goHome}>
            Ana Menuye Don
          </button>
          {hasSelection && (
            <div className="personnel-selection-pill">
              {filters.selectedPersonnelIds.length}
              {' '}
              kisi secildi
            </div>
          )}
        </div>
      </header>

      <nav className="personnel-module-tabs" aria-label="Personel alt menusu">
        <NavLink to="/personnel/calendar" className={({ isActive }) => (isActive ? 'active' : '')}>
          Takvim
        </NavLink>
        <NavLink to="/personnel/list" className={({ isActive }) => (isActive ? 'active' : '')}>
          Genel Liste
        </NavLink>
        <button
          type="button"
          className={`personnel-profile-tab${location.pathname.includes('/personnel/profile') ? ' active' : ''}`}
          onClick={handleProfileNav}
          disabled={!singleSelection}
        >
          Bireysel Profil
        </button>
        <NavLink to="/personnel/reports" className={({ isActive }) => (isActive ? 'active' : '')}>
          Raporlar
        </NavLink>
      </nav>

      <main className="personnel-module-content">
        {children}
      </main>
    </div>
  );
};

export default PersonnelLayout;


