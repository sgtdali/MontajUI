import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, Settings, LogOut, FileText, Library } from 'lucide-react';
import { Button } from '../ui/button';
import { useAuth } from '../../context/AuthContext';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: 'installations' | 'tasks' | 'dashboard' | 'settings' | 'library';
  onTabChange: (tab: 'installations' | 'tasks' | 'dashboard' | 'settings' | 'library') => void;
}

const navItems: {
  id: LayoutProps['activeTab'];
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'installations', label: 'Kurulumlar', icon: Package },
  { id: 'tasks', label: 'Gorev Kartlari', icon: FileText },
  { id: 'library', label: 'Makine Kutuphanesi', icon: Library },
  { id: 'settings', label: 'Ayarlar', icon: Settings },
];

export const Layout: React.FC<LayoutProps> = ({ children, activeTab, onTabChange }) => {
  const { logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const isToolUser = hasRole('ToolUser');

  return (
    <div className="grid h-screen overflow-hidden grid-cols-[16rem_1fr] gap-6 bg-inventory-bg">
      <aside className="relative w-64 h-full bg-white border-r border-slate-200 p-6 font-bold">
        <div className="mb-8">
          <h1 className="text-slate-900 flex items-center gap-2 text-3xl">
            <Package className="size-10" />
            Saha Operasyon
          </h1>
        </div>

        <nav className="space-y-2">
          {navItems.map(({ id, label, icon: Icon }) => (
            <Button
              key={id}
              variant={activeTab === id ? 'secondary' : 'ghost'}
              className="w-full justify-start"
              onClick={() => onTabChange(id)}
            >
              <Icon className="size-4 mr-2" />
              {label}
            </Button>
          ))}
        </nav>

        <div className="absolute bottom-6 left-0 w-full px-6 space-y-2">
          {!isToolUser && (
            <Button variant="ghost" className="border w-full justify-center" onClick={() => navigate('/home')}>
              Ana Navigasyon
            </Button>
          )}
          <Button
            variant="destructive"
            className="w-full justify-center bg-[#030213] text-white hover:bg-[#030213]/90"
            onClick={logout}
          >
            Cikis Yap
          </Button>
        </div>
      </aside>

      <div className="inventory-workspace">
        <div className="flex-1 min-h-0 h-full flex flex-col">{children}</div>
      </div>
    </div>
  );
};
