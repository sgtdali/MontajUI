import React from 'react';
import { MachinePackage, InstallationStatus, OperationalStatus, Project } from './types';
import { formatDateRange } from './utils';
import { Layers, CheckCircle2, ArrowRight, Play, Pause, Plus, ArrowLeft } from 'lucide-react';

interface ProjectDetailProps {
  project: Project;
  machines: MachinePackage[];
  onSelectMachine: (machineId: string) => void;
  onOpenLibrary: () => void;
  onBack: () => void;
}

export const ProjectDetail: React.FC<ProjectDetailProps> = ({
  project,
  machines,
  onSelectMachine,
  onOpenLibrary,
  onBack
}) => {
  const groupedMachines = machines.reduce((groups, machine) => {
    const area = machine.master.cellArea;
    if (!groups[area]) {
      groups[area] = [];
    }
    groups[area].push(machine);
    return groups;
  }, {} as Record<string, MachinePackage[]>);

  const StatusBadge = ({ opStatus }: { opStatus: OperationalStatus }) => {
    switch (opStatus) {
      case OperationalStatus.Completed:
        return (
          <span className="inline-flex items-center gap-1.5 rounded px-2.5 py-0.5 text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 size={10} /> Tamamlandi
          </span>
        );
      case OperationalStatus.Running:
        return (
          <span className="inline-flex items-center gap-1.5 rounded px-2.5 py-0.5 text-[10px] font-bold uppercase bg-slate-900 text-white border border-slate-800">
            <Play size={10} fill="currentColor" /> Devam
          </span>
        );
      case OperationalStatus.Paused:
        return (
          <span className="inline-flex items-center gap-1.5 rounded px-2.5 py-0.5 text-[10px] font-bold uppercase bg-amber-100 text-amber-800 border border-amber-200">
            <Pause size={10} fill="currentColor" /> Duraklatildi
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 rounded px-2.5 py-0.5 text-[10px] font-bold uppercase bg-slate-100 text-slate-500 border border-slate-200">
            Beklemede
          </span>
        );
    }
  };

  return (
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_1fr] bg-slate-50">
      <div className="max-w-7xl mx-auto w-full mb-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft size={12} /> Projeler
            </button>
            <h1 className="text-2xl font-bold text-slate-900 mt-2">{project.code}</h1>
            {project.name && <p className="mt-1 text-sm text-slate-600">{project.name}</p>}
          </div>
          <div className="flex items-center gap-6">
            <button
              onClick={onOpenLibrary}
              className="bg-slate-900 hover:bg-slate-800 text-slate-50 px-4 py-2 rounded-lg font-bold text-xs uppercase shadow-sm flex items-center gap-2 transition-all"
            >
              <Plus size={14} /> Makine Ekle
            </button>
            <div className="text-right">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Toplam</span>
              <span className="text-xl font-bold text-slate-900">{machines.length}</span>
            </div>
            <div className="text-right">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Aktif</span>
              <span className="text-xl font-bold text-slate-900">
                {machines.filter((m) => m.master.operationalStatus === OperationalStatus.Running).length}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto w-full min-h-0 overflow-y-auto space-y-8 pr-2">
        {(Object.entries(groupedMachines) as [string, MachinePackage[]][]).map(([area, areaMachines]) => (
          <div key={area} className="space-y-4">
            <div className="flex items-center gap-2 text-slate-600">
              <Layers size={16} className="text-slate-400" />
              <h3 className="text-sm font-semibold uppercase tracking-wide">{area}</h3>
            </div>

            <div className="min-h-0 overflow-hidden rounded-lg border border-slate-200 bg-white inventory-scroll">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 bg-white text-sm font-medium text-muted-foreground border-b border-slate-200">
                  <tr>
                    <th className="pl-6 px-6 py-4 w-[25%] min-w-[300px]">Makine</th>
                    <th className="px-6 py-4">Layout Ref</th>
                    <th className="px-6 py-4 text-center">Durum</th>
                    <th className="px-6 py-4 w-48">Ilerleme</th>
                    <th className="px-6 py-4 text-right">Hedef Aralik</th>
                    <th className="pr-6 px-6 py-4 w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {areaMachines.map((machine) => {
                    const progress = machine.master.progressPercent;
                    const isBlocked = machine.master.status === InstallationStatus.Blocked;
                    return (
                      <tr
                        key={machine.id}
                        onClick={() => onSelectMachine(machine.id)}
                        className={`cursor-pointer transition-colors hover:bg-slate-50 ${
                          isBlocked ? 'bg-rose-50/70' : ''
                        }`}
                      >
                        <td className="pl-6 px-6 py-4">
                          <div className="font-semibold text-slate-900">{machine.master.machineCode}</div>
                          <div className="text-xs text-slate-600">{machine.master.machineName}</div>
                        </td>
                        <td className="px-6 py-4 font-mono text-[11px] text-slate-600">
                          {machine.master.layoutCode}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <StatusBadge opStatus={machine.master.operationalStatus} />
                        </td>
                        <td className="px-6 py-4">
                          <div className="h-1.5 w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                            <div
                              className={`h-full rounded-full ${progress === 100 ? 'bg-emerald-500' : 'bg-slate-900'}`}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <div className="mt-1 text-right text-[10px] font-mono text-slate-500">{progress}%</div>
                        </td>
                        <td className="px-6 py-4 text-right text-xs text-slate-600">
                          {formatDateRange(machine.master.targetStartDate, machine.master.targetFinishDate)}
                        </td>
                        <td className="pr-6 px-6 py-4 text-right text-slate-300">
                          <ArrowRight size={16} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
