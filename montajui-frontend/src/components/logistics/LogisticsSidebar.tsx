import React, { useMemo } from 'react';
import {
  Package,
  Box,
  FileText,
  Map,
  LayoutDashboard,
  Truck,
  ClipboardList,
  LogOut,
  ChevronLeft,
  Layout,
  Layers
} from 'lucide-react';
import { Button } from '../ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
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
  // Project Selection Props
  lineProjects: Array<{ id: number; name: string }>;
  machineProjects: Array<{ id: number; name: string; parentProjectId?: number | null }>;
  selectedLineProjectId: string;
  selectedMachineProjectId: string;
  onLineProjectChange: (id: string) => void;
  onMachineProjectChange: (id: string) => void;
};

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Gösterge Paneli', icon: LayoutDashboard },
  { id: 'products', label: 'Envanter Yönetimi', icon: Package },
  { id: 'crates', label: 'Paketleme İstasyonu', icon: Box },
  { id: 'shipments', label: 'Sevkiyat Planlama', icon: Truck },
  { id: 'packing-list', label: 'Çeki Listesi Özeti', icon: ClipboardList },
  { id: 'reports', label: 'Resmi Raporlar', icon: FileText },
  { id: 'field-layout', label: 'Saha Yerleşimi', icon: Map },
];

const LogisticsSidebar: React.FC<LogisticsSidebarProps> = ({
  activeView,
  onViewChange,
  isToolUser,
  onNavigateHome,
  onLogout,
  lineProjects,
  machineProjects,
  selectedLineProjectId,
  selectedMachineProjectId,
  onLineProjectChange,
  onMachineProjectChange,
}) => {
  const filteredMachineOptions = useMemo(() => {
    if (!selectedLineProjectId || selectedLineProjectId === 'none') return machineProjects;
    return machineProjects.filter((mp) => String(mp.parentProjectId) === selectedLineProjectId);
  }, [machineProjects, selectedLineProjectId]);

  return (
    <aside className="relative w-72 h-full bg-[#0f172a] text-slate-300 border-r border-slate-800 flex flex-col">
      <div className="p-6 border-b border-slate-800 bg-[#1e293b]/50">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-inventory-primary rounded-xl">
            <Layout className="text-white size-6" />
          </div>
          <div>
            <h1 className="text-white font-bold text-lg leading-tight uppercase tracking-wider">Logiplan Pro</h1>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">v2.5 Professional</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase font-black text-slate-500 tracking-widest ml-1">Hat Projesi</Label>
            <Select value={selectedLineProjectId || 'none'} onValueChange={onLineProjectChange}>
              <SelectTrigger className="h-10 bg-slate-900/50 border-slate-700 text-white focus:ring-inventory-primary">
                <SelectValue placeholder="Hat Seçin" />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-700 text-white">
                <SelectItem value="none">Hat Seçilmedi</SelectItem>
                {lineProjects.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase font-black text-slate-500 tracking-widest ml-1">Makine / İş Emri</Label>
            <Select
              value={selectedMachineProjectId || 'none'}
              onValueChange={onMachineProjectChange}
            >
              <SelectTrigger className="h-10 bg-slate-900/50 border-slate-700 text-white focus:ring-inventory-primary">
                <SelectValue placeholder="Makine Seçin" />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-700 text-white">
                <SelectItem value="none">Makine Seçilmedi</SelectItem>
                {filteredMachineOptions.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 mt-4 overflow-y-auto inventory-scroll">
        <Label className="px-3 text-[10px] uppercase font-black text-slate-600 tracking-widest mb-2 block">Operasyonel Akış</Label>
        {navItems.map(({ id, label, icon: Icon }) => {
          const isActive = activeView === id;
          return (
            <button
              key={id}
              onClick={() => onViewChange(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 group ${isActive
                ? 'bg-inventory-primary text-white shadow-lg shadow-inventory-primary/20'
                : 'hover:bg-slate-800 text-slate-400 hover:text-white'
                }`}
            >
              <Icon className={`size-4 ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-inventory-primary'}`} />
              <span className="flex-1 text-left">{label}</span>
              {isActive && <div className="size-1.5 rounded-full bg-white animate-pulse" />}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-2">
        {!isToolUser && (
          <Button
            variant="ghost"
            className="w-full justify-start text-slate-400 hover:bg-slate-800 hover:text-white border border-slate-800"
            onClick={onNavigateHome}
          >
            <ChevronLeft className="size-4 mr-2" />
            Ana Panel
          </Button>
        )}
        <Button
          variant="ghost"
          className="w-full justify-start text-red-400 hover:bg-red-500/10 hover:text-red-500"
          onClick={onLogout}
        >
          <LogOut className="size-4 mr-2" />
          Güvenli Çıkış
        </Button>
      </div>
    </aside>
  );
};

export default LogisticsSidebar;
