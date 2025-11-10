import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

type PersonnelLayoutProps = {
  children: React.ReactNode;
};

const PersonnelLayout: React.FC<PersonnelLayoutProps> = ({ children }) => {
  const navigate = useNavigate();

  const goHome = () => {
    navigate('/home');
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
        </div>
      </header>

      <nav className="personnel-module-tabs" aria-label="Personel alt menusu">
        <NavLink to="/personnel/list" className={({ isActive }) => (isActive ? 'active' : '')}>
          Genel Liste
        </NavLink>
        <NavLink to="/personnel/calendar" className={({ isActive }) => (isActive ? 'active' : '')}>
          Takvim
        </NavLink>
        <NavLink to="/personnel/capacity" className={({ isActive }) => (isActive ? 'active' : '')}>
          Kapasite
        </NavLink>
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


