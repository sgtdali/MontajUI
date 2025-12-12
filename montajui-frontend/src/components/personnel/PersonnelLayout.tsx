import React, { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Users, CalendarRange, BarChart3, Home, LogOut } from 'lucide-react';
import { Button } from '../ui/button';
import { useAuth } from '../../context/AuthContext';

type PersonnelLayoutProps = {
  children: React.ReactNode;
};

type NavItem = {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
};

const PersonnelLayout: React.FC<PersonnelLayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  const navItems: NavItem[] = useMemo(
    () => [
      { label: 'Genel Liste', path: '/personnel/list', icon: Users },
      { label: 'Takvim', path: '/personnel/calendar', icon: CalendarRange },
      { label: 'Raporlar', path: '/personnel/reports', icon: BarChart3 },
    ],
    [],
  );

  const isActive = (path: string) => location.pathname.startsWith(path);

  return (
    <div className="grid h-screen overflow-hidden grid-cols-[16rem_1fr] gap-6 bg-inventory-bg">
      <aside className="relative h-full bg-white border-r border-slate-200 p-6 flex flex-col">
        <div className="mb-8">
          <h1 className="text-slate-900 flex items-center gap-2 text-3xl font-bold">
            <Users className="size-10" />
            Personel Yonetimi
          </h1>
        </div>

        <nav className="space-y-2 flex-1">
          {navItems.map(({ label, path, icon: Icon }) => (
            <Button
              key={path}
              variant={isActive(path) ? 'secondary' : 'ghost'}
              className="w-full justify-start"
              onClick={() => navigate(path)}
            >
              <Icon className="size-4 mr-2" />
              {label}
            </Button>
          ))}
        </nav>

        <div className="space-y-2">
          <Button
            variant="ghost"
            className="border w-full justify-center"
            onClick={() => navigate('/home')}
          >
            Ana Navigasyon
          </Button>
          <Button
            variant="destructive"
            className="w-full justify-center bg-[#030213] text-white hover:bg-[#030213]/90"
            onClick={logout}
          >
            Çıkış Yap
          </Button>
        </div>
      </aside>

      <main className="overflow-hidden h-full pr-6">
        <div className="flex-1 min-h-0 h-full flex flex-col">
          {children}
        </div>
      </main>
    </div>
  );
};

export default PersonnelLayout;
