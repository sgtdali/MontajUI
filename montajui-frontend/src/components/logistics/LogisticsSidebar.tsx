import React from 'react';
import {
  Package,
  Box,
  Container as ContainerIcon,
  FileText,
  Map,
  LayoutDashboard,
} from 'lucide-react';
import { Button } from '../ui/button';
import type { ViewState } from './types';

type NavItem = {
  id: ViewState;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

type LogisticsSidebarProps = {
  activeView: ViewState;
  onViewChange: (view: ViewState) => void;
  isToolUser: boolean;
  onNavigateHome: () => void;
  onLogout: () => void;
};

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: '1. Inventory', icon: Package },
  { id: 'crates', label: '2. Packaging', icon: Box },
  { id: 'containers', label: '3. Load Containers', icon: ContainerIcon },
  { id: 'reports', label: '4. Shipment Report', icon: FileText },
  { id: 'field-layout', label: '5. Field Layout', icon: Map },
];

const LogisticsSidebar: React.FC<LogisticsSidebarProps> = ({
  activeView,
  onViewChange,
  isToolUser,
  onNavigateHome,
  onLogout,
}) => (
  <aside className="relative w-64 h-full bg-white border-r border-slate-200 p-6 font-bold">
    <div className="mb-8">
      <h1 className="text-slate-900 flex items-center gap-2 text-3xl">
        <Box className="size-10" />
        Lojistik Yönetimi
      </h1>
      <p className="text-xs mt-2 text-slate-500">Warehouse & Shipment Management</p>
    </div>

    <nav className="space-y-2">
      {navItems.map(({ id, label, icon: Icon }) => (
        <Button
          key={id}
          variant={activeView === id ? 'secondary' : 'ghost'}
          className="w-full justify-start"
          onClick={() => onViewChange(id)}
        >
          <Icon className="size-4 mr-2" />
          {label}
        </Button>
      ))}
    </nav>

    <div className="absolute bottom-6 left-0 w-full px-6 space-y-2">
      {!isToolUser && (
        <Button variant="ghost" className="border w-full justify-center" onClick={onNavigateHome}>
          Ana Navigasyon
        </Button>
      )}
      <Button
        variant="destructive"
        className="w-full justify-center bg-[#030213] text-white hover:bg-[#030213]/90"
        onClick={onLogout}
      >
        Çıkış Yap
      </Button>
    </div>
  </aside>
);

export default LogisticsSidebar;
