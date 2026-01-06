import React from 'react';
import { MachinePackage, InstallationStatus } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { AlertOctagon, CheckCircle2, FastForward, Hammer } from 'lucide-react';

export const OverviewTab: React.FC<{ data: MachinePackage }> = ({ data }) => {
  
  // Calculate Stats
  const totalActivities = data.activities.length;
  const completed = data.activities.filter(a => a.status === InstallationStatus.Completed).length;
  const blocked = data.activities.filter(a => a.status === InstallationStatus.Blocked).length; // This is purely based on status field, simpler for overview
  const inProgress = data.activities.filter(a => a.status === InstallationStatus.InProgress).length;
  const pending = totalActivities - completed - blocked - inProgress;

  const chartData = [
    { name: 'Completed', value: completed, color: '#10b981' },
    { name: 'In Progress', value: inProgress, color: '#3b82f6' },
    { name: 'Blocked', value: blocked, color: '#ef4444' },
    { name: 'Pending', value: pending, color: '#cbd5e1' },
  ];

  // Logic for Next Executable Activity
  // Simple logic: First activity that is Not Started and has no blockers (simplified check)
  const nextActivity = data.activities.find(a => a.status === InstallationStatus.NotStarted);

  return (
    <div className="space-y-6">
       
       {/* Top KPI Cards */}
       <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between">
             <div>
                <p className="text-xs text-slate-500 uppercase font-bold">Overall Progress</p>
                <p className="text-2xl font-bold text-slate-800">{Math.round((completed / totalActivities) * 100)}%</p>
             </div>
             <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                <CheckCircle2 size={20} />
             </div>
          </div>
          <div className="bg-red-50 p-5 rounded-lg border border-red-100 shadow-sm flex items-center justify-between">
             <div>
                <p className="text-xs text-red-500 uppercase font-bold">Critical Blockers</p>
                <p className="text-2xl font-bold text-red-700">{blocked}</p>
             </div>
             <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center text-red-500">
                <AlertOctagon size={20} />
             </div>
          </div>
          <div className="bg-blue-50 p-5 rounded-lg border border-blue-100 shadow-sm flex items-center justify-between">
             <div>
                <p className="text-xs text-blue-500 uppercase font-bold">Active Tasks</p>
                <p className="text-2xl font-bold text-blue-700">{inProgress}</p>
             </div>
             <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-500">
                <Hammer size={20} />
             </div>
          </div>
          <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between">
             <div>
                <p className="text-xs text-slate-500 uppercase font-bold">Days on Site</p>
                <p className="text-2xl font-bold text-slate-800">5</p>
             </div>
             <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                <FastForward size={20} />
             </div>
          </div>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart Section */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm flex flex-col items-center justify-center">
             <h3 className="text-sm font-bold text-slate-700 w-full mb-4">Activity Status Breakdown</h3>
             <div className="w-full h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                   <PieChart>
                      <Pie
                         data={chartData}
                         cx="50%"
                         cy="50%"
                         innerRadius={60}
                         outerRadius={80}
                         paddingAngle={5}
                         dataKey="value"
                      >
                         {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                         ))}
                      </Pie>
                      <Tooltip />
                   </PieChart>
                </ResponsiveContainer>
             </div>
             <div className="flex gap-4 flex-wrap justify-center mt-4">
                {chartData.map((d) => (
                   <div key={d.name} className="flex items-center gap-2 text-xs">
                      <div className="w-3 h-3 rounded-full" style={{backgroundColor: d.color}}></div>
                      <span className="text-slate-600">{d.name} ({d.value})</span>
                   </div>
                ))}
             </div>
          </div>

          {/* Actionable Insights */}
          <div className="lg:col-span-2 space-y-6">
             
             {/* Next Activity Card */}
             <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50">
                   <h3 className="font-bold text-slate-800">Next Actionable Step</h3>
                </div>
                <div className="p-6">
                   {nextActivity ? (
                      <div className="flex items-start gap-4">
                         <div className="p-3 bg-brand-100 text-brand-600 rounded-lg">
                            <FastForward size={24} />
                         </div>
                         <div>
                            <h4 className="text-lg font-bold text-slate-900">{nextActivity.name}</h4>
                            <p className="text-sm text-slate-500 mb-3">{nextActivity.code} • {nextActivity.durationHours} Hours • {nextActivity.assignedTo || 'Unassigned'}</p>
                            <button className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded font-medium text-sm shadow-sm transition-colors">
                               Start Activity
                            </button>
                         </div>
                      </div>
                   ) : (
                      <p className="text-slate-500 italic">No next activity identified or all blocked.</p>
                   )}
                </div>
             </div>

             {/* Blocker Summary */}
             <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                   <h3 className="font-bold text-slate-800">Why can't we proceed?</h3>
                   <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded border border-red-100">{blocked} Blockers</span>
                </div>
                <div className="divide-y divide-slate-100">
                   {/* Hardcoded visual representation of the blocked logic from constants */}
                   <div className="p-4 flex gap-3 hover:bg-slate-50 transition-colors">
                      <AlertOctagon className="text-red-500 shrink-0 mt-0.5" size={18} />
                      <div>
                         <p className="text-sm font-bold text-slate-800">Utility Missing: Air Supply (6 Bar)</p>
                         <p className="text-xs text-slate-500">Blocking: Pneumatic Supply Connection (UTIL-001)</p>
                      </div>
                   </div>
                   <div className="p-4 flex gap-3 hover:bg-slate-50 transition-colors">
                      <AlertOctagon className="text-red-500 shrink-0 mt-0.5" size={18} />
                      <div>
                         <p className="text-sm font-bold text-slate-800">Consumable Missing: Hydraulic Oil (Mobil DTE 25)</p>
                         <p className="text-xs text-slate-500">Blocking: Hydraulic System Fill (COMM-001)</p>
                      </div>
                   </div>
                </div>
             </div>
          </div>
       </div>
    </div>
  );
};

