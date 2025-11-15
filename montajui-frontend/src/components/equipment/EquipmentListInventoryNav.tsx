import { LayoutDashboard, Package, AlertCircle, ArrowRightLeft, History, MapPin, ClipboardList, AlertTriangle, ListChecks } from 'lucide-react';
import { Button } from '../ui/button';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

// EquipmentList.tsx'teki View tipi ile birebir
type View =
  | 'dashboard'
  | 'products'
  | 'low-stock'
  | 'locations'
  | 'stock-movement'
  | 'transactions'
  | 'assignments'
  | 'scrap-loss-report'
  | 'movement-report'
  | 'stock-overview'
  | 'critical-stock'
  | 'count-sessions';

interface InventoryNavProps {
  currentView: View;
  onViewChange: (view: View) => void;
}


export default function EquipmentListInventoryNav({ currentView, onViewChange }: InventoryNavProps) {
  const { logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const isToolUser = hasRole('ToolUser');
  const navItems: { id: View; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard',      label: 'Dashboard',      icon: LayoutDashboard },
    { id: 'products',       label: 'Tüm Ürünler',    icon: Package },
    { id: 'low-stock',      label: 'Düşük Stok',     icon: AlertCircle },
    { id: 'locations',      label: 'Lokasyonlar',    icon: MapPin },
    { id: 'stock-movement', label: 'Stok Hareketi',  icon: ArrowRightLeft },
    { id: 'transactions',   label: 'İşlem Geçmişi',  icon: History },
    { id: 'assignments',    label: 'Aktif Zimmetler', icon: ClipboardList },
    { id: 'movement-report', label: 'Hareket Raporu', icon: ListChecks },
    { id: 'stock-overview', label: 'Stok Genel Bakış', icon: Package },
    { id: 'critical-stock', label: 'Kritik Stoklar', icon: AlertCircle },
    { id: 'count-sessions', label: 'Envanter Sayımı', icon: ClipboardList },
    { id: 'scrap-loss-report', label: 'Hurda & Kayıp Raporu', icon: AlertTriangle },
  ];

  return (
 <aside className="relative w-64 h-full bg-white border-r border-slate-200 p-6 font-bold">
      <div className="mb-8">
        <h1 className="text-slate-900 flex items-center gap-2 text-3xl">
          <Package className="size-10" />
          Envanter Yönetimi
        </h1>
      </div>

      <nav className="space-y-2">
        {navItems.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            variant={currentView === id ? 'secondary' : 'ghost'}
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
          <Button variant="ghost" className="border w-full justify-center" onClick={() => navigate('/home')}>
            Ana Navigasyon
          </Button>
        )}
        <Button
          variant="destructive"
          className="w-full justify-center bg-[#030213] text-white hover:bg-[#030213]/90"
          onClick={logout}
        >
          Çıkış Yap
        </Button>
      </div>
    </aside>
  );
}
