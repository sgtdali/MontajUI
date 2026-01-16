import React from 'react';
import { ArrowRight, Layers } from 'lucide-react';
import { MachinePackage, OperationalStatus, InstallationStatus, Project, ProjectStatus } from './types';
import { formatDateRange } from './utils';

interface ProjectsListProps {
  projects: Project[];
  machines: MachinePackage[];
  onSelectProject: (projectId: string) => void;
}

const ProjectStatusBadge = ({ status }: { status: ProjectStatus }) => {
  const styles: Record<ProjectStatus, string> = {
    Devam: 'bg-slate-900 text-white border-slate-800',
    Durduruldu: 'bg-amber-100 text-amber-800 border-amber-200',
    Blocked: 'bg-rose-100 text-rose-800 border-rose-200',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded px-2.5 py-0.5 text-[10px] font-bold uppercase border ${styles[status]}`}>
      {status}
    </span>
  );
};

export const ProjectsList: React.FC<ProjectsListProps> = ({ projects, machines, onSelectProject }) => {
  const getProjectMachines = (projectId: string) => machines.filter(machine => machine.projectId === projectId);

  const resolveStatus = (project: Project, projectMachines: MachinePackage[]): ProjectStatus => {
    if (projectMachines.some(machine => machine.master.status === InstallationStatus.Blocked)) {
      return 'Blocked';
    }
    if (projectMachines.some(machine => machine.master.operationalStatus === OperationalStatus.Running)) {
      return 'Devam';
    }
    return project.status;
  };

  return (
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_1fr] bg-slate-50">
      <div className="max-w-7xl mx-auto w-full mb-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Projeler</h1>
            <p className="mt-1 text-sm text-slate-600">Kurulum takvimi proje listesi.</p>
          </div>
          <div className="text-right">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Toplam Proje</span>
            <span className="text-xl font-bold text-slate-900">{projects.length}</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto w-full min-h-0 overflow-y-auto space-y-4 pr-2">
        <div className="min-h-0 overflow-hidden rounded-lg border border-slate-200 bg-white inventory-scroll">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-white text-sm font-medium text-muted-foreground border-b border-slate-200">
              <tr>
                <th className="pl-6 px-6 py-4 w-[30%] min-w-[300px]">Proje</th>
                <th className="px-6 py-4 text-center">Durum</th>
                <th className="px-6 py-4 w-48">Ilerleme</th>
                <th className="px-6 py-4 text-center">Toplam / Aktif</th>
                <th className="px-6 py-4 text-right">Hedef Aralik</th>
                <th className="pr-6 px-6 py-4 w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {projects.map((project) => {
                const projectMachines = getProjectMachines(project.id);
                const total = projectMachines.length;
                const active = projectMachines.filter(m => m.master.operationalStatus === OperationalStatus.Running).length;
                const avgProgress = total > 0
                  ? Math.round(projectMachines.reduce((sum, machine) => sum + machine.master.progressPercent, 0) / total)
                  : 0;
                const status = resolveStatus(project, projectMachines);

                return (
                  <tr
                    key={project.id}
                    onClick={() => onSelectProject(project.id)}
                    className="cursor-pointer transition-colors hover:bg-slate-50"
                  >
                    <td className="pl-6 px-6 py-4">
                      <div className="flex items-center gap-2 text-slate-900">
                        <Layers size={14} className="text-slate-400" />
                        <div className="font-semibold">{project.code}</div>
                      </div>
                      {project.name && <div className="text-xs text-slate-600">{project.name}</div>}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <ProjectStatusBadge status={status} />
                    </td>
                    <td className="px-6 py-4">
                      <div className="h-1.5 w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                        <div
                          className={`h-full rounded-full ${avgProgress === 100 ? 'bg-emerald-500' : 'bg-slate-900'}`}
                          style={{ width: `${avgProgress}%` }}
                        />
                      </div>
                      <div className="mt-1 text-right text-[10px] font-mono text-slate-500">{avgProgress}%</div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="text-xs font-semibold text-slate-900">{total}</div>
                      <div className="text-[10px] text-slate-500">{active} aktif</div>
                    </td>
                    <td className="px-6 py-4 text-right text-xs text-slate-600">
                      {formatDateRange(project.targetStart, project.targetEnd)}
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
    </div>
  );
};
