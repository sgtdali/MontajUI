import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './MainNavigation.css';

type NavItem = {
  id: string;
  title: string;
  description: string;
  accent: 'blue' | 'green' | 'purple' | 'orange' | 'teal';
  action?: () => void;
  comingSoon?: boolean;
  badgeText?: string;
};

const MainNavigation: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const isAdmin = user?.role?.toLowerCase() === 'admin';

  const navItems: NavItem[] = useMemo(
    () => [
      {
        id: 'projects',
        title: 'Projeler',
        description: 'Proje akislari, dashboard ve tum dosyalar tek ekranda.',
        accent: 'blue',
        action: () => navigate('/projects'),
      },
      {
        id: 'equipment',
        title: 'Aparat / Ekipman',
        description: 'Atolye aparatlarinizi ve ekipman envanterinizi takip edin.',
        accent: 'green',
        action: () => navigate('/equipment'),
      },
      {
        id: 'personnel',
        title: 'Personel',
        description: 'Izin, gorevlendirme ve calisma durumlarini merkezi olarak yonetin.',
        accent: 'orange',
        action: () => navigate('/personnel/calendar'),
      },
      {
        id: 'instructions',
        title: 'Talimat Paneli',
        description: 'Montaj talimatlarini olusturun, duzenleyin ve arayip bulun.',
        accent: 'purple',
        action: () => navigate('/instructions'),
      },
      {
        id: 'designer',
        title: 'Talimat Tasarim Demo',
        description: 'HTML tabanli sablon mantigini deneyimleyin.',
        accent: 'teal',
        action: () => navigate('/instruction-designer'),
      },
      {
        id: 'admin',
        title: 'Admin Panel',
        description: 'Kullanici rollerini ve hesaplari yonetin.',
        accent: 'orange',
        action: isAdmin ? () => navigate('/admin') : undefined,
        comingSoon: !isAdmin,
        badgeText: !isAdmin ? 'Yetki gerekli' : undefined,
      },
    ],
    [isAdmin, navigate],
  );

  return (
    <div className="main-nav-container">
      <div className="main-nav-inner">
        <header className="main-nav-hero">
          <div className="main-nav-hero-copy">
            <span className="main-nav-eyebrow">Merhaba {user?.username ?? 'kullanici'}</span>
            <h1>Montaj operasyonlariniz icin hafif ve hizli bir kontrol merkezi</h1>
            <p>
              Projeler, talimatlar ve aparat listeleri tek merkezde. Ekip arkadaşlarinizla
              ayni bilgiyi paylasirken surecinizi kontrol altinda tutun.
            </p>
          </div>
          <div className="main-nav-hero-actions">
            <button
              type="button"
              className="main-nav-primary-button"
              onClick={() => navigate('/projects')}
            >
              Projelere Git
            </button>
            <button
              type="button"
              className="main-nav-logout-button"
              onClick={logout}
            >
              Cikis Yap
            </button>
          </div>
        </header>

        <section className="main-nav-grid">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`main-nav-card accent-${item.accent}${item.comingSoon ? ' disabled' : ''}`}
              onClick={item.action}
              disabled={item.comingSoon}
            >
              <div className="main-nav-card-badge">#{item.id}</div>
              <div className="main-nav-card-content">
                <h2>{item.title}</h2>
                <p>{item.description}</p>
              </div>
              <div className="main-nav-card-footer">
                <span>Ayrintilara bak</span>
                <span aria-hidden="true">→</span>
              </div>
              {item.comingSoon && (
                <span className="main-nav-state">
                  {item.badgeText ?? 'Yakinda'}
                </span>
              )}
            </button>
          ))}
        </section>
      </div>
    </div>
  );
};

export default MainNavigation;
