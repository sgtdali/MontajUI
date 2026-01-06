import React from 'react';
import { MachinePackage } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export const PersonnelTab: React.FC<{ data: MachinePackage }> = ({ data }) => {
  
  // Aggregate data for chart
  const chartData = data.timeLog.map(log => ({
     name: log.personnelName,
     planned: log.plannedHours,
     actual: log.actualHours,
     activity: data.activities.find(a => a.id === log.activityId)?.code || 'Unknown'
  }));

  return (
    <div className="space-y-6">
       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Time Logs Table */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm">
             <div className="p-4 border-b border-slate-100 bg-slate-50">
               <h3 className="font-bold text-slate-700">Daily Logs</h3>
             </div>
             <div className="overflow-x-auto">
                <table className="w-full text-left">
                   <thead className="text-xs text-slate-400 uppercase bg-slate-50 border-b border-slate-100">
                      <tr>
                         <th className="px-4 py-3">Date</th>
                         <th className="px-4 py-3">Person</th>
                         <th className="px-4 py-3">Role</th>
                         <th className="px-4 py-3">Activity</th>
                         <th className="px-4 py-3 text-right">Hrs</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-100">
                      {data.timeLog.map(log => {
                         const actCode = data.activities.find(a => a.id === log.activityId)?.code;
                         return (
                            <tr key={log.id} className="hover:bg-slate-50">
                               <td className="px-4 py-3 text-xs text-slate-500">{log.date}</td>
                               <td className="px-4 py-3 text-sm font-medium text-slate-800">{log.personnelName}</td>
                               <td className="px-4 py-3 text-xs text-slate-500">{log.role}</td>
                               <td className="px-4 py-3 text-xs font-mono text-slate-600">{actCode}</td>
                               <td className="px-4 py-3 text-right text-sm font-bold text-slate-800">{log.actualHours}</td>
                            </tr>
                         );
                      })}
                   </tbody>
                </table>
             </div>
          </div>

          {/* Visualization */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-4 flex flex-col">
             <h3 className="font-bold text-slate-700 mb-6">Planned vs Actual Hours</h3>
             <div className="flex-1 min-h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                   <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" width={80} tick={{fontSize: 12}} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        cursor={{fill: '#f1f5f9'}}
                      />
                      <Legend />
                      <Bar dataKey="planned" fill="#cbd5e1" name="Planned" radius={[0, 4, 4, 0]} barSize={20} />
                      <Bar dataKey="actual" fill="#3b82f6" name="Actual" radius={[0, 4, 4, 0]} barSize={20} />
                   </BarChart>
                </ResponsiveContainer>
             </div>
          </div>
       </div>
    </div>
  );
};

