
import React, { useState, useMemo } from 'react';
import { MachinePackage } from './types';
import { MachineMasterTab } from './Tabs/MachineMasterTab';
import { InstallationFlowTab } from './Tabs/InstallationFlowTab';
import { UtilitiesTab } from './Tabs/UtilitiesTab';
import { ConsumablesTab } from './Tabs/ConsumablesTab';
import { OtherMacSpecsTab } from './Tabs/OtherMacSpecsTab';
import { PersonnelTab } from './Tabs/PersonnelTab';
import { OverviewTab } from './Tabs/OverviewTab';
import { formatDate } from './utils';
import { MOCK_TEMPLATES } from './constants';
import {
  Settings,
  Workflow,
  Zap,
  Droplet,
  Users,
  Activity,
  Construction,
  ChevronRight,
  Library,
  RefreshCw,
} from 'lucide-react';

interface MachineViewProps {
  data: MachinePackage;
  onBack: () => void;
  onOpenTask: (taskId: string) => void;
}

export const MachineView: React.FC<MachineViewProps> = ({ data, onBack, onOpenTask }) => {
  const [activeTab, setActiveTab] = useState<number>(0);

  // Sync Logic
  const template = useMemo(() => MOCK_TEMPLATES.find(t => t.id === data.templateId), [data.templateId]);
  const hasUpdate = template && data.templateVersion && template.version > data.templateVersion;

  const tabs = [
    {
      id: 'master',
      label: 'Makine Ozeti',
      icon: Settings,
      render: () => <MachineMasterTab data={data} onOpenTask={onOpenTask} />,
    },
    {
      id: 'flow',
      label: 'Kurulum Akisi',
      icon: Workflow,
      render: () => <InstallationFlowTab data={data} />,
    },
    {
      id: 'utils',
      label: 'Utilities',
      icon: Zap,
      render: () => <UtilitiesTab data={data} />,
    },
    {
      id: 'consumables',
      label: 'Consumables',
      icon: Droplet,
      render: () => <ConsumablesTab data={data} />,
    },
    {
      id: 'otherSpecs',
      label: 'Diger Teknik',
      icon: Construction,
      render: () => <OtherMacSpecsTab data={data} />,
    },
    {
      id: 'personnel',
      label: 'Personel & Sure',
      icon: Users,
      render: () => <PersonnelTab data={data} />,
    },
    {
      id: 'overview',
      label: 'Durum & Ozet',
      icon: Activity,
      render: () => <OverviewTab data={data} />,
    },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="bg-white border-b border-slate-200 z-10 print:hidden">
        
        <div className="px-8 py-3 border-b border-slate-100 flex items-center justify-between">
           <div className="flex items-center gap-2">
              <button
                onClick={onBack}
                className="text-[10px] font-bold uppercase text-slate-500 hover:text-slate-900 transition-colors tracking-wide flex items-center gap-1"
              >
                Kurulumlar
              </button>
              <ChevronRight size={10} className="text-slate-300" />
              <span className="text-[10px] font-bold uppercase text-slate-900">{data.master.machineCode}</span>
           </div>

           {data.templateId && (
             <div className="flex items-center gap-4">
                {hasUpdate && (
                  <button className="bg-amber-100 text-amber-800 border border-amber-200 px-3 py-1 rounded-full text-[10px] font-bold uppercase flex items-center gap-2 animate-pulse hover:bg-amber-200 transition-colors">
                    <RefreshCw size={12} /> Guncelleme Var (v{template.version})
                  </button>
                )}
                <span className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <Library size={12} /> Kutuphane ile eslesen
                </span>
             </div>
           )}
        </div>

        <div className="px-8 py-6 flex justify-between items-start">
          <div className="flex items-center gap-5">
            <div className="w-12 h-12 bg-slate-900 rounded-lg flex items-center justify-center text-white font-black text-xl">
              M
            </div>
            <div>
              <div className="flex items-center gap-3">
                 <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{data.master.machineCode}</h1>
                 <span className={`px-2 py-0.5 rounded text-[10px] font-black tracking-wider uppercase border ${
                   data.master.status === 'Blocked' 
                   ? 'bg-rose-100 text-rose-800 border-rose-200' 
                   : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                 }`}>
                   {data.master.status}
                 </span>
              </div>
              <p className="text-slate-500 text-xs mt-1 font-semibold uppercase tracking-wide">
                {data.master.machineName} <span className="mx-2 text-slate-300">|</span> {data.master.cellArea}
              </p>
            </div>
          </div>
          
          <div className="flex gap-12">
             <MetaItem label="Project" value={data.master.projectCode} />
             <MetaItem label="Target Start" value={formatDate(data.master.targetStartDate)} />
             <MetaItem label="Engineer" value={data.master.responsibleEngineer} />
          </div>
        </div>
      </div>

      <div className="px-8 bg-white border-b border-slate-200 sticky top-0 z-10 print:hidden">
        <div className="flex gap-8">
          {tabs.map((tab, index) => {
            const Icon = tab.icon;
            const isActive = activeTab === index;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(index)}
                className={`flex items-center gap-2 pb-3 pt-4 text-xs font-bold uppercase tracking-wide transition-all border-b-2
                  ${isActive 
                    ? 'border-slate-900 text-slate-900' 
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
              >
                <Icon size={14} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-8 print:p-0">
        <div className="max-w-[1600px] mx-auto min-h-full pb-20 print:pb-0">
            {tabs[activeTab].render()}
        </div>
      </div>
    </div>
  );
};

const MetaItem = ({ label, value }: { label: string, value: string }) => (
  <div className="text-right">
     <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-0.5">{label}</p>
     <p className="text-sm font-bold text-slate-900">{value}</p>
  </div>
);

