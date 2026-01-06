
import React, { useState } from 'react';
import { MachinePackage, Crate, OperationalStatus, ProgressMode, StopReason, WorkBlock, WorkBlockValue, VendorProcessScope, ProcessType } from '../types';
import { formatDate } from '../utils';
import { MOCK_TASK_CARDS } from '../constants';
import { 
  Package, Calendar, User, AlertCircle, Upload, Check, X, 
  Box, Play, Pause, Settings, CheckCircle2, History, TrendingUp, AlertTriangle, Briefcase, Users, FileText, BarChart3, Clock, Library, Info
} from 'lucide-react';

export const MachineMasterTab: React.FC<{ data: MachinePackage, onOpenTask: (id: string) => void }> = ({ data, onOpenTask }) => {
  const [m, setM] = useState(data.master);
  const [isLogEffortModalOpen, setLogEffortModalOpen] = useState(false);

  // Stop Reason & Effort Modal States
  const [selectedStopReason, setSelectedStopReason] = useState<StopReason | ''>('');
  const [stopNote, setStopNote] = useState('');
  const [effortValue, setEffortValue] = useState<WorkBlockValue>(0.5);

  const relatedTasks = MOCK_TASK_CARDS.filter(t => t.machineIds.includes(data.id));

  const handleStart = () => {
    if (m.operationalStatus === OperationalStatus.Running) return;
    
    setM(prev => ({
      ...prev,
      operationalStatus: OperationalStatus.Running,
      lastStatusChangeDate: new Date().toISOString(),
      actualStartDate: prev.actualStartDate || new Date().toISOString().split('T')[0],
    }));
  };

  const handleStopRequest = () => {
    setLogEffortModalOpen(true);
  };

  const handleConfirmEffort = () => {
    if ((m.operationalStatus === OperationalStatus.Running) && effortValue === null) {
       alert("Please select effort value.");
       return;
    }

    if (selectedStopReason === StopReason.Nonconformity && !stopNote) {
       alert("Note is mandatory for Nonconformity.");
       return;
    }

    const newBlock: WorkBlock = {
      id: `WB-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      value: effortValue,
      enteredBy: 'J. Reynolds',
      stopReason: selectedStopReason ? (selectedStopReason as StopReason) : undefined,
      note: stopNote
    };

    const newActualEffort = m.actualEffortDays + effortValue;
    const newProgress = m.progressMode === ProgressMode.AUTO 
      ? Math.min(100, Math.round((newActualEffort / m.plannedEffortDays) * 100))
      : m.progressPercent;

    setM(prev => ({
      ...prev,
      operationalStatus: selectedStopReason ? OperationalStatus.Paused : OperationalStatus.NotStarted,
      actualEffortDays: newActualEffort,
      progressPercent: newProgress,
      lastStatusChangeDate: new Date().toISOString(),
      workBlocks: [...prev.workBlocks, newBlock]
    }));

    setLogEffortModalOpen(false);
    setSelectedStopReason('');
    setStopNote('');
    setEffortValue(0.5);
  };

  const handleFinalize = () => {
    if (window.confirm("Finalize this installation? Actual finish date will be set to today.")) {
       setM(prev => ({
         ...prev,
         operationalStatus: OperationalStatus.Completed,
         actualFinishDate: new Date().toISOString().split('T')[0]
       }));
    }
  };

  const updateVendorScope = (scopeId: string, updates: Partial<VendorProcessScope>) => {
    setM(prev => ({
      ...prev,
      vendorScopes: prev.vendorScopes.map(s => s.id === scopeId ? { ...s, ...updates } : s)
    }));
  };

  const toggleVendorSupport = () => {
    setM(prev => ({
      ...prev,
      vendorSupportRequired: !prev.vendorSupportRequired
    }));
  };

  const handleDateInput = (val: string) => {
    const digits = val.replace(/\D/g, '');
    if (digits.length === 8) {
      return `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4, 8)}`;
    }
    return val;
  };

  const SectionHeader = ({ icon: Icon, title }: { icon: any, title: string }) => (
    <div className="flex items-center gap-2 mb-4 mt-8 first:mt-0 pb-2 border-b border-slate-200">
      <Icon size={16} className="text-brand-600" />
      <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">{title}</h3>
    </div>
  );

  const StatusColorMap: Record<OperationalStatus, string> = {
    [OperationalStatus.NotStarted]: 'bg-slate-200 text-slate-600 border-slate-300',
    [OperationalStatus.Running]: 'bg-slate-900 text-white border-slate-950',
    [OperationalStatus.Paused]: 'bg-amber-100 text-amber-800 border-amber-200',
    [OperationalStatus.Completed]: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    [OperationalStatus.Cancelled]: 'bg-rose-100 text-rose-800 border-rose-200',
  };

  const isOverrun = m.actualEffortDays > m.plannedEffortDays;
  const remainingEffort = Math.max(0, m.plannedEffortDays - m.actualEffortDays);

  return (
    <div className="space-y-6">
      
      {/* SECTION 1: INSTALLATION EFFORT & PROGRESS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
           <div className="flex justify-between items-start mb-6">
              <div>
                 <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Installation Progress</span>
                 <div className="flex items-center gap-4">
                    <span className="text-4xl font-bold text-slate-900">{m.progressPercent}%</span>
                    <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase border ${StatusColorMap[m.operationalStatus]}`}>
                       {m.operationalStatus.replace('_', ' ')}
                    </span>
                    {isOverrun && (
                       <span className="px-2 py-1 rounded text-[10px] font-bold uppercase bg-rose-500/20 text-rose-600 border border-rose-500/30">
                         OVERRUN
                       </span>
                    )}
                 </div>
              </div>
              
              <div className="flex gap-3">
                 {m.operationalStatus !== OperationalStatus.Running && m.operationalStatus !== OperationalStatus.Completed && (
                    <button 
                      onClick={handleStart}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2 shadow-md transition-all active:scale-95"
                    >
                       <Play size={20} fill="currentColor" /> START PERIOD
                    </button>
                 )}
                 {m.operationalStatus === OperationalStatus.Running && (
                    <button 
                      onClick={handleStopRequest}
                      className="bg-amber-600 hover:bg-amber-500 text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2 shadow-md transition-all active:scale-95"
                    >
                       <Pause size={20} fill="currentColor" /> STOP / LOG EFFORT
                    </button>
                 )}
                 {m.progressPercent >= 100 && m.operationalStatus !== OperationalStatus.Completed && (
                    <button 
                      onClick={handleFinalize}
                      className="bg-slate-700 hover:bg-slate-600 text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2 shadow-md transition-all active:scale-95"
                    >
                       <CheckCircle2 size={20} /> FINALIZE
                    </button>
                 )}
              </div>
           </div>

           <div className="w-full bg-slate-100 h-4 rounded-full border border-slate-200 overflow-hidden mb-4 relative">
              <div 
                 className={`h-full transition-all duration-1000 ${isOverrun ? 'bg-rose-500' : 'bg-brand-400'}`}
                 style={{ width: `${m.progressPercent}%` }}
              />
           </div>
           <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
              <span>Planned Effort: {m.plannedEffortDays} Days</span>
              <span>Actual: {m.actualEffortDays} Days</span>
           </div>
        </div>

        <div className="lg:col-span-4 grid grid-cols-2 gap-4">
           <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-center items-center text-center shadow-sm">
              <span className="text-[10px] font-bold text-slate-400 uppercase mb-2">Total Effort</span>
              <span className="text-2xl font-mono font-bold text-slate-900">
                 {m.actualEffortDays.toFixed(1)} <span className="text-xs font-normal text-slate-500">days</span>
              </span>
              <div className="text-[10px] text-slate-500 mt-2">({m.workBlocks.length} blocks logged)</div>
           </div>
           <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-center items-center text-center shadow-sm">
              <span className="text-[10px] font-bold text-slate-400 uppercase mb-2">Remaining</span>
              <span className={`text-2xl font-mono font-bold ${remainingEffort <= 0 ? 'text-emerald-500' : 'text-brand-600'}`}>
                 {remainingEffort.toFixed(1)} <span className="text-xs font-normal text-slate-500">days</span>
              </span>
              <TrendingUp size={16} className="mt-2 text-slate-400" />
           </div>
        </div>
      </div>

      {/* BASELINE PERFORMANCE METRICS (READ-ONLY) */}
      {m.baselineMetrics && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
           <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                 <BarChart3 size={16} className="text-brand-600" />
                 <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Base Performance Metrics</h3>
              </div>
              <span className="text-[9px] font-bold text-slate-400 uppercase flex items-center gap-1">
                 <Library size={10} /> Managed by Machine Library
              </span>
           </div>
           <div className="p-5 grid grid-cols-1 md:grid-cols-4 gap-6">
              <BaselineItem 
                 icon={Users} 
                 label="Crew Size" 
                 value={`${m.baselineMetrics.standardCrewSize} Persons`} 
                 subValue={m.baselineMetrics.crewComposition}
              />
              <BaselineItem 
                 icon={Clock} 
                 label="Planned Effort" 
                 value={`${m.baselineMetrics.plannedInstallationEffort.toFixed(1)} Days`} 
              />
              <div className="md:col-span-2 bg-slate-50 p-3 rounded-lg border border-slate-100">
                 <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2 flex items-center gap-1">
                    <Info size={10} /> Notes & Assumptions
                 </label>
                 <p className="text-[11px] text-slate-600 leading-relaxed italic">
                    {m.baselineMetrics.performanceNotes || "No specific baseline notes provided."}
                 </p>
              </div>
           </div>
        </div>
      )}

      {/* LAST ACTIVITY SNAPSHOT */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex items-center justify-between shadow-sm">
         <div className="flex items-center gap-4">
            <History size={20} className="text-slate-400" />
            <div>
               <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Last Status Change</p>
               <p className="text-sm font-semibold text-slate-900">
                 {formatDate(m.lastStatusChangeDate)}
               </p>
            </div>
         </div>
         {m.workBlocks.length > 0 && (
            <div className="flex items-center gap-8 border-l border-slate-100 pl-8">
               <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Last Effort Unit</p>
                  <p className="text-sm font-semibold text-brand-600">+{m.workBlocks[m.workBlocks.length-1].value} Day Block</p>
               </div>
               {m.workBlocks[m.workBlocks.length-1].stopReason && (
                  <div>
                     <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Last Reason</p>
                     <p className="text-sm font-semibold text-amber-600">{m.workBlocks[m.workBlocks.length-1].stopReason?.replace('_', ' ')}</p>
                  </div>
               )}
            </div>
         )}
      </div>

      {/* METADATA GRID */}
      <SectionHeader icon={Settings} title="Machine Master Metadata" />
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
         <DataCard2 label="Machine Code" value={m.machineCode} highlight />
         <DataCard2 label="Layout Code" value={m.layoutCode} />
         <DataCard2 label="Cell / Area" value={m.cellArea} />
         <DataCard2 label="Engineer" value={m.responsibleEngineer} />
      </div>

      {/* PROJECT TIMELINE */}
      <SectionHeader icon={Calendar} title="Project Timeline" />
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
         <DataCard2 label="Shipment" value={formatDate(m.shipmentDate)} />
         <DataCard2 label="Site Arrival" value={formatDate(m.siteArrivalDate)} success />
         <DataCard2 label="Target Start" value={formatDate(m.targetStartDate)} />
         <DataCard2 label="Actual Finish" value={formatDate(m.actualFinishDate)} />
      </div>

      {/* VENDOR SCOPE & PROCESS EFFORT */}
      <div className="flex items-center gap-3 mb-4 mt-8 pb-2 border-b border-slate-200">
         <div className="flex items-center gap-3 cursor-pointer select-none py-1 group" onClick={toggleVendorSupport}>
            <div className={`w-10 h-5 rounded-full relative transition-all duration-300 ${m.vendorSupportRequired ? 'bg-slate-900' : 'bg-slate-200'}`}>
               <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-300 ${m.vendorSupportRequired ? 'left-5.5' : 'left-0.5'}`} />
            </div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-hover:text-slate-900 transition-colors">Vendor Support</span>
         </div>
         <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
            SAWTECH INTERNATIONAL SCOPE MATRIX
         </h3>
      </div>

      <div className={`bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm transition-all duration-500 ${!m.vendorSupportRequired ? 'opacity-40 pointer-events-none' : 'opacity-100'}`}>
         <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[1000px]">
               <thead className="text-[10px] text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200 bg-slate-50">
                  <tr>
                     <th className="px-6 py-4">Process Type</th>
                     <th className="px-6 py-4 w-24 text-center">Included</th>
                     <th className="px-6 py-4 w-40">Start Date</th>
                     <th className="px-6 py-4 w-40">End Date</th>
                     <th className="px-6 py-4 w-36 text-center">Duration (Days)</th>
                     <th className="px-6 py-4 w-32 text-center">Headcount</th>
                     <th className="px-6 py-4">Notes</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-slate-100 text-slate-700">
                  {m.vendorScopes.map((scope) => (
                     <tr key={scope.id} className={`${!scope.included ? 'opacity-50 grayscale bg-slate-50/50' : ''} transition-all`}>
                        <td className="px-6 py-4 font-bold text-slate-900">{scope.processType}</td>
                        <td className="px-6 py-4">
                           <div className="flex justify-center">
                              <button 
                                 onClick={() => updateVendorScope(scope.id, { included: !scope.included })}
                                 className={`w-10 h-5 rounded-full relative transition-colors ${scope.included ? 'bg-slate-900' : 'bg-slate-200'}`}
                              >
                                 <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${scope.included ? 'left-5.5' : 'left-0.5'}`} />
                              </button>
                           </div>
                        </td>
                        <td className="px-6 py-4 w-40">
                           <input 
                              type="text" 
                              disabled={!scope.included || !m.vendorSupportRequired}
                              value={scope.plannedStartDate ? formatDate(scope.plannedStartDate) : ''}
                              placeholder="dd.mm.yyyy"
                              onChange={(e) => updateVendorScope(scope.id, { plannedStartDate: handleDateInput(e.target.value) })}
                              className="bg-slate-50 border border-slate-200 rounded px-2 py-1 w-full font-mono text-center outline-none focus:border-brand-500 disabled:opacity-50 text-slate-900"
                           />
                        </td>
                        <td className="px-6 py-4 w-40">
                           <input 
                              type="text" 
                              disabled={!scope.included || !m.vendorSupportRequired}
                              value={scope.plannedEndDate ? formatDate(scope.plannedEndDate) : ''}
                              placeholder="dd.mm.yyyy"
                              onChange={(e) => updateVendorScope(scope.id, { plannedEndDate: handleDateInput(e.target.value) })}
                              className="bg-slate-50 border border-slate-200 rounded px-2 py-1 w-full font-mono text-center outline-none focus:border-brand-500 disabled:opacity-50 text-slate-900"
                           />
                        </td>
                        <td className="px-6 py-4 text-center">
                           <div className="flex items-center justify-center gap-2">
                              <input 
                                 type="number" 
                                 step="0.5" 
                                 disabled={!scope.included || !m.vendorSupportRequired}
                                 value={scope.plannedDurationDays}
                                 onChange={(e) => updateVendorScope(scope.id, { plannedDurationDays: parseFloat(e.target.value) || 0 })}
                                 className="bg-slate-50 border border-slate-200 rounded px-2 py-1 w-16 font-mono text-center outline-none focus:border-brand-500 disabled:opacity-50 text-slate-900"
                              />
                              <span className="text-slate-500 font-bold">d</span>
                           </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                           <div className="flex items-center justify-center gap-2">
                              <Users size={14} className="text-slate-400" />
                              <input 
                                 type="number" 
                                 disabled={!scope.included || !m.vendorSupportRequired}
                                 value={scope.plannedHeadcount}
                                 onChange={(e) => updateVendorScope(scope.id, { plannedHeadcount: parseInt(e.target.value) || 0 })}
                                 className="bg-slate-50 border border-slate-200 rounded px-2 py-1 w-16 font-mono text-center outline-none focus:border-brand-500 disabled:opacity-50 text-slate-900"
                              />
                           </div>
                        </td>
                        <td className="px-6 py-4">
                           <input 
                              type="text" 
                              disabled={!scope.included || !m.vendorSupportRequired}
                              value={scope.notes || ''}
                              onChange={(e) => updateVendorScope(scope.id, { notes: e.target.value })}
                              placeholder="Process scope details..."
                              className="bg-slate-50 border border-slate-200 rounded px-3 py-1 w-full outline-none focus:border-brand-500 disabled:opacity-50 text-slate-900"
                           />
                        </td>
                     </tr>
                  ))}
               </tbody>
            </table>
         </div>
      </div>

      {/* GENERAL REMARKS */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
         <div className="md:col-span-12">
            <SectionHeader icon={AlertCircle} title="General Remarks" />
            <div className="bg-white border border-slate-200 rounded p-5 h-[100px] shadow-sm">
               <p className="text-sm text-slate-600 leading-relaxed italic">
                 {m.remarks || "No persistent remarks for this unit."}
               </p>
            </div>
         </div>
      </div>

      {/* LOG EFFORT MODAL */}
      {isLogEffortModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
           <div className="bg-white border border-slate-200 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex justify-between items-center">
                 <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <CheckCircle2 size={18} className="text-brand-600" /> Close Work Period
                 </h3>
                 <button onClick={() => setLogEffortModalOpen(false)} className="text-slate-400 hover:text-slate-900"><X size={20} /></button>
              </div>
              <div className="p-6 space-y-6">
                 <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-3">Completed Effort (Days)</label>
                    <div className="grid grid-cols-5 gap-2">
                       {[0.0, 0.5, 1.0, 1.5, 2.0].map(val => (
                          <button 
                            key={val}
                            onClick={() => setEffortValue(val as WorkBlockValue)}
                            className={`py-3 rounded border font-bold text-[10px] transition-all ${effortValue === val ? 'bg-slate-900 border-slate-950 text-white' : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'}`}
                          >
                             {val === 0 ? '0.0' : val.toFixed(1)}
                          </button>
                       ))}
                    </div>
                 </div>
                 <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Stop Reason (Optional)</label>
                    <select 
                       value={selectedStopReason}
                       onChange={(e) => setSelectedStopReason(e.target.value as StopReason)}
                       className="w-full bg-slate-50 border border-slate-200 rounded p-3 text-sm text-slate-900 outline-none focus:border-brand-600"
                    >
                       <option value="">Continuing / No Stop...</option>
                       <option value={StopReason.MissingShipment}>Missing Shipment</option>
                       <option value={StopReason.SiteNotReady}>Site Not Ready</option>
                       <option value={StopReason.MissingTools}>Missing Tools/Equipment</option>
                       <option value={StopReason.MissingPart}>Missing Part</option>
                       <option value={StopReason.Nonconformity}>Nonconformity</option>
                       <option value={StopReason.InsufficientResources}>Insufficient Resources</option>
                       <option value={StopReason.Other}>Other Issue</option>
                    </select>
                 </div>
                 <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Work Note</label>
                    <textarea 
                       value={stopNote}
                       onChange={(e) => setStopNote(e.target.value)}
                       placeholder="Summary of progress in this block..."
                       className="w-full bg-slate-50 border border-slate-200 rounded p-3 text-sm text-slate-900 h-20 resize-none outline-none focus:border-brand-600"
                    />
                 </div>
              </div>
              <div className="p-5 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
                 <button onClick={() => setLogEffortModalOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Cancel</button>
                 <button onClick={handleConfirmEffort} className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2 rounded font-bold text-xs uppercase shadow-lg">
                    Log {effortValue.toFixed(1)} Days
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

const BaselineItem = ({ icon: Icon, label, value, subValue }: { icon: any, label: string, value: string, subValue?: string }) => (
  <div className="flex gap-3">
     <div className="p-2 rounded bg-slate-900 text-brand-400 shrink-0 h-fit">
        <Icon size={16} />
     </div>
     <div className="flex flex-col">
        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
        <span className="text-sm font-bold text-slate-900">{value}</span>
        {subValue && <span className="text-[10px] text-slate-500 mt-1 italic">{subValue}</span>}
     </div>
  </div>
);

const DataCard2 = ({ label, value, highlight, success }: { label: string, value: string, highlight?: boolean, success?: boolean }) => (
  <div className="bg-white border border-slate-200 rounded p-4 flex flex-col justify-center h-24 shadow-sm">
    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-2">{label}</span>
    <span className={`text-sm font-bold truncate ${highlight ? 'text-brand-600' : success ? 'text-emerald-600' : 'text-slate-900'}`}>{value}</span>
  </div>
);

