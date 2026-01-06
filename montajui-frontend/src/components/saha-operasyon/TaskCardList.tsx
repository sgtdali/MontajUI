import React, { useState } from 'react';
import { TaskCard, OperationalStatus } from './types';
import { formatDate } from './utils';
import { FileText, Search, Plus, ArrowRight, Layers } from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Label } from '../ui/label';

interface TaskCardListProps {
  tasks: TaskCard[];
  onSelectTask: (taskId: string) => void;
}

export const TaskCardList: React.FC<TaskCardListProps> = ({ tasks, onSelectTask }) => {
  const [filterArea, setFilterArea] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const filteredTasks = tasks.filter((t) => {
    return (filterArea === '' || t.cellArea === filterArea) && (filterStatus === '' || t.status === filterStatus);
  });

  const areas = Array.from(new Set(tasks.map((t) => t.cellArea)));
  const statuses = Object.values(OperationalStatus);

  return (
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_auto_1fr] bg-slate-50">
      <div className="max-w-7xl mx-auto w-full mb-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Gorev Kartlari</h1>
            <p className="mt-1 text-sm text-slate-600">Saha paketleri ve gorev kartlari.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button className="bg-slate-900 text-white hover:bg-slate-800">
              <Plus size={16} />
              Yeni Kart
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto w-full mb-8">
        <Card className="rounded-lg border border-slate-200 bg-white">
          <CardContent className="space-y-4 !pt-6">
            <div className="grid gap-4 md:grid-cols-4 items-end">
              <div className="space-y-1">
                <Label htmlFor="task-search">Ara</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
                  <input
                    id="task-search"
                    type="text"
                    placeholder="Kart no veya ad..."
                    className="w-full rounded-md border border-slate-200 bg-white pl-9 pr-4 py-2 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="task-area">Hucre / Alan</Label>
                <select
                  id="task-area"
                  value={filterArea}
                  onChange={(e) => setFilterArea(e.target.value)}
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
                >
                  <option value="">Tum Alanlar</option>
                  {areas.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="task-status">Durum</Label>
                <select
                  id="task-status"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
                >
                  <option value="">Tum Durumlar</option>
                  {statuses.map((s) => (
                    <option key={s} value={s}>
                      {s.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Button
                  variant="outline"
                  className="w-full border-slate-200 text-slate-700 hover:bg-slate-50"
                  onClick={() => {
                    setFilterArea('');
                    setFilterStatus('');
                  }}
                >
                  Temizle
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="max-w-7xl mx-auto w-full min-h-0 overflow-hidden rounded-lg border border-slate-200 bg-white inventory-scroll">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 bg-white text-sm font-medium text-muted-foreground border-b border-slate-200">
            <tr>
              <th className="pl-6 px-6 py-4 w-[25%] min-w-[300px]">Gorev Bilgisi</th>
              <th className="px-6 py-4">Hucre / Alan</th>
              <th className="px-6 py-4 text-center">Durum</th>
              <th className="px-6 py-4 text-right">Plan Donemi</th>
              <th className="pr-6 px-6 py-4 w-12"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {filteredTasks.map((t) => (
              <tr
                key={t.id}
                onClick={() => onSelectTask(t.id)}
                className="cursor-pointer transition-colors hover:bg-slate-50"
              >
                <td className="pl-6 px-6 py-4">
                  <div className="flex items-center gap-2 font-semibold text-slate-900">
                    <FileText size={14} className="text-slate-400" />
                    {t.taskId}
                  </div>
                  <div className="text-xs text-slate-600">{t.taskName}</div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                    <Layers size={12} className="text-slate-400" />
                    {t.cellArea}
                  </div>
                </td>
                <td className="px-6 py-4 text-center">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase border ${
                      t.status === OperationalStatus.Running
                        ? 'bg-slate-900 text-white border-slate-950'
                        : t.status === OperationalStatus.Completed
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}
                  >
                    {t.status.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="text-xs font-mono text-slate-900">
                    {formatDate(t.plannedStartDate)} - {formatDate(t.plannedEndDate)}
                  </div>
                  <div className="mt-0.5 text-[10px] font-bold uppercase text-slate-500">
                    {t.plannedDurationDays} gun
                  </div>
                </td>
                <td className="pr-6 px-6 py-4 text-right text-slate-300">
                  <ArrowRight size={16} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
