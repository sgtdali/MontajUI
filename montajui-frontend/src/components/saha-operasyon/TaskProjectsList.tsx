import React from 'react';
import { ArrowRight, Layers } from 'lucide-react';
import { OperationalStatus, Project, TaskCard } from './types';
import { formatDate } from './utils';

interface TaskProjectsListProps {
  projects: Project[];
  tasks: TaskCard[];
  onSelectProject: (projectId: string) => void;
}

export const TaskProjectsList: React.FC<TaskProjectsListProps> = ({ projects, tasks, onSelectProject }) => {
  const getProjectTasks = (projectId: string) => tasks.filter(task => task.projectId === projectId);

  return (
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_1fr] bg-slate-50">
      <div className="max-w-7xl mx-auto w-full mb-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Projeler</h1>
            <p className="mt-1 text-sm text-slate-600">Gorev karti projeleri.</p>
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
                <th className="pl-6 px-6 py-4 w-[35%] min-w-[300px]">Proje</th>
                <th className="px-6 py-4 text-center">Toplam Kart</th>
                <th className="px-6 py-4 text-center">Aktif</th>
                <th className="px-6 py-4 text-right">Son Guncelleme</th>
                <th className="pr-6 px-6 py-4 w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {projects.map((project) => {
                const projectTasks = getProjectTasks(project.id);
                const total = projectTasks.length;
                const active = projectTasks.filter(task => task.status !== OperationalStatus.Completed).length;
                const latestUpdate = projectTasks
                  .map(task => task.updatedAt)
                  .filter(Boolean)
                  .sort()
                  .pop();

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
                    <td className="px-6 py-4 text-center font-semibold text-slate-900">{total}</td>
                    <td className="px-6 py-4 text-center text-xs text-slate-600">{active}</td>
                    <td className="px-6 py-4 text-right text-xs text-slate-600">
                      {latestUpdate ? formatDate(latestUpdate) : '-'}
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
