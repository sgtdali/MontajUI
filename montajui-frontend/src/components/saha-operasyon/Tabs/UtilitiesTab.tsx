import React, { useState, useMemo } from 'react';
import { MachinePackage, UtilityRequirement, UtilityCategory, UtilityStatus } from '../types';
import { 
  Plus, 
  Trash2, 
  Zap, 
  Wind, 
  Flame, 
  Droplet, 
  Activity, 
  CircleDot, 
  Info,
  CheckCircle2,
  Settings2,
  Edit2,
  Workflow,
  Factory,
  Waves,
  Library
} from 'lucide-react';

const UTILITY_TYPES: UtilityCategory[] = [
  'Electrical Power',
  'Compressed Air',
  'Flammable Gas',
  'Cooling Water',
  'Domestic Water',
  'Other Gases',
  'Exhaust / Ventilation',
  'Drainage'
];

const UTILITY_STATUSES = [
  UtilityStatus.ToDo,
  UtilityStatus.Pending,
  UtilityStatus.Done,
  UtilityStatus.Delayed
];

const AIR_QUALITY_OPTIONS = ['Dry', 'Oiled', 'Instrument Air'];
const GAS_SUPPLY_STATES = ['Vapor', 'Liquid'];
const PHASES = ['Kurulum', 'Devreye Alma', 'Proses'];
const RESPONSIBILITIES = ['Customer', 'Internal', 'Vendor'];
const INSULATION_OPTIONS = ['Yes', 'No'];

const UtilityIcon = ({ type, size = 18 }: { type: UtilityCategory, size?: number }) => {
  switch (type) {
    case 'Electrical Power': return <Zap size={size} className="text-amber-400" />;
    case 'Compressed Air': return <Wind size={size} className="text-blue-400" />;
    case 'Flammable Gas': return <Flame size={size} className="text-orange-500" />;
    case 'Cooling Water': return <Droplet size={size} className="text-cyan-400" />;
    case 'Domestic Water': return <Droplet size={size} className="text-blue-300" />;
    case 'Other Gases': return <CircleDot size={size} className="text-emerald-500" />;
    case 'Exhaust / Ventilation': return <Factory size={size} className="text-brand-400" />;
    case 'Drainage': return <Waves size={size} className="text-blue-500" />;
    default: return <Settings2 size={size} className="text-slate-400" />;
  }
};

const StatusBadge = ({ status }: { status: UtilityStatus }) => {
  const styles: Record<UtilityStatus, string> = {
    [UtilityStatus.Done]: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    [UtilityStatus.Pending]: 'bg-amber-100 text-amber-800 border-amber-200',
    [UtilityStatus.ToDo]: 'bg-slate-100 text-slate-500 border-slate-200',
    [UtilityStatus.Delayed]: 'bg-rose-100 text-rose-800 border-rose-200',
  };
  return (
    <span className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[9px] font-black border uppercase ${styles[status]}`}>
      {status === UtilityStatus.Done ? <CheckCircle2 size={10} /> : <CircleDot size={10} />}
      {status}
    </span>
  );
};

export const UtilitiesTab: React.FC<{ data: MachinePackage }> = ({ data }) => {
  const [utilities, setUtilities] = useState<UtilityRequirement[]>(data.utilities);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const isManagedByLibrary = data.templateId !== undefined;

  const [form, setForm] = useState<Partial<UtilityRequirement>>({
    type: 'Electrical Power',
    responsibility: 'Customer',
    requiredBeforePhase: 'Kurulum',
    status: UtilityStatus.ToDo,
    insulationRequired: 'No'
  });

  const handleSave = () => {
    if (isManagedByLibrary) return;
    
    let finalName = form.name || '';
    if (form.type === 'Flammable Gas') finalName = `Flammable Gas Connection – ${form.gasType || 'Generic'}`;
    else if (form.type === 'Other Gases') finalName = `Gas Connection – ${form.gasType || 'Generic'}`;
    else if (form.type === 'Compressed Air' && !finalName) finalName = "Compressed Air Connection";
    else if (form.type === 'Electrical Power' && !finalName) finalName = "Electrical Connection";
    else if (form.type === 'Cooling Water' && !finalName) finalName = "Cooling Water Connection";
    else if (form.type === 'Domestic Water' && !finalName) finalName = "Domestic Water Connection";
    else if (form.type === 'Exhaust / Ventilation' && !finalName) finalName = "Exhaust / Ventilation Connection";
    else if (form.type === 'Drainage' && !finalName) finalName = "Drainage Connection";

    if (editingId) {
      setUtilities(prev => prev.map(u => u.id === editingId ? { ...u, ...form, name: finalName, ready: form.status === UtilityStatus.Done } as UtilityRequirement : u));
      setEditingId(null);
    } else {
      const newUtil: UtilityRequirement = {
        ...form,
        id: `u-${Date.now()}`,
        name: finalName,
        ready: form.status === UtilityStatus.Done,
        specification: form.specification || '',
        connectionPoint: form.connectionPoint || '',
        notes: form.notes || '',
        status: form.status || UtilityStatus.ToDo
      } as UtilityRequirement;
      setUtilities(prev => [...prev, newUtil]);
      setIsAdding(false);
    }
    setForm({ type: 'Electrical Power', responsibility: 'Customer', requiredBeforePhase: 'Kurulum', status: UtilityStatus.ToDo, insulationRequired: 'No' });
  };

  const handleDelete = (id: string) => {
    if (isManagedByLibrary) return;
    const util = utilities.find(u => u.id === id);
    if (util?.status === UtilityStatus.Done) return;
    if (window.confirm(`Are you sure you want to delete "${util?.name}"?`)) {
      setUtilities(prev => prev.filter(u => u.id !== id));
    }
  };

  const grouped = useMemo(() => {
    return UTILITY_TYPES.reduce((acc, type) => {
      const filtered = (utilities as UtilityRequirement[]).filter(u => u.type === type);
      if (filtered.length > 0) acc[type] = filtered;
      return acc;
    }, {} as Record<string, UtilityRequirement[]>);
  }, [utilities]);

  const Field = ({ label, value, unit, highlight }: { label: string, value: any, unit?: string, highlight?: string }) => (
    <div>
      <span className="block text-[8px] font-black text-slate-500 uppercase tracking-wider mb-0.5">{label}</span>
      <span className={`text-[11px] font-bold ${highlight || 'text-slate-900'}`}>
        {value || value === 0 ? `${value}${unit ? ` ${unit}` : ''}` : '—'}
      </span>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
      <div className="lg:col-span-8 space-y-6">
        <div className="flex justify-between items-center">
           <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-widest flex items-center gap-2">
                 <Settings2 size={16} className="text-brand-600" /> Utility Definition (SSOT)
              </h2>
              <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-tighter">Machine Requirements & Technical Specifications</p>
           </div>
           
           <div className="flex items-center gap-4">
             {isManagedByLibrary && (
                <span className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <Library size={12} /> Machine Library tarafından yönetilir
                </span>
             )}
             {!isManagedByLibrary && !isAdding && (
               <button onClick={() => setIsAdding(true)} className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-bold text-[10px] uppercase shadow-lg flex items-center gap-2 transition-all">
                  <Plus size={14} /> Add New Requirement
               </button>
             )}
           </div>
        </div>

        {(isAdding || editingId) && !isManagedByLibrary && (
           <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xl animate-in fade-in slide-in-from-top-4 duration-300">
              <div className="mt-8 flex justify-end gap-3 border-t border-slate-100 pt-6">
                <button onClick={() => { setIsAdding(false); setEditingId(null); }} className="px-6 py-2 text-[10px] font-bold text-slate-400 uppercase hover:text-slate-900 transition-colors">Cancel</button>
                <button onClick={handleSave} className="bg-slate-900 text-white px-8 py-2 rounded-lg font-bold text-[10px] uppercase">Confirm</button>
              </div>
           </div>
        )}

        <div className="space-y-8">
           {(Object.entries(grouped) as [UtilityCategory, UtilityRequirement[]][]).map(([type, list]) => (
             <div key={type} className="space-y-4">
                <div className="flex items-center gap-3 border-b border-slate-200 pb-2">
                   <UtilityIcon type={type} />
                   <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest">{type}</h3>
                </div>
                
                <div className="grid grid-cols-1 gap-4">
                   {list.map(u => (
                     <div key={u.id} className={`bg-white border rounded-xl p-6 hover:bg-slate-50 transition-all group relative overflow-hidden ${u.status === UtilityStatus.Done ? 'border-emerald-500/30 shadow-emerald-50/50' : 'border-slate-200 shadow-sm'}`}>
                        <div className="flex justify-between items-center mb-5 border-b border-slate-100 pb-4">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded ${type === 'Electrical Power' ? 'bg-amber-500/10 text-amber-600' : 'bg-blue-500/10 text-blue-600'}`}>
                              <UtilityIcon type={type} />
                            </div>
                            <div>
                              <h4 className="text-base font-bold text-slate-900 group-hover:text-brand-600 transition-colors uppercase tracking-tight">{u.name}</h4>
                              <p className="text-[10px] text-slate-500 font-bold uppercase">Infrastructure Reference</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <StatusBadge status={u.status} />
                            {!isManagedByLibrary && (
                              <>
                                <button onClick={() => { setEditingId(u.id); setForm(u); }} className="p-2 text-slate-400 hover:text-brand-600 transition-colors"><Edit2 size={14} /></button>
                                <button onClick={() => handleDelete(u.id)} className="p-2 text-slate-400 hover:text-rose-600 transition-colors"><Trash2 size={14} /></button>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-4">
                            <h5 className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] border-l-2 border-slate-200 pl-2">Technical Parameters</h5>
                            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                              {type === 'Electrical Power' ? (
                                <>
                                  <Field label="Voltage (V)" value={u.voltage} unit="V" />
                                  <Field label="Hz" value={u.hz} unit="Hz" />
                                  <Field label="Consumption (kW)" value={u.consumptionKw} unit="kW" />
                                  <Field label="Phase" value={u.phaseValue} />
                                </>
                              ) : (
                                <>
                                  <Field label="Pressure (bar)" value={u.pressureBar} unit="bar" />
                                  <Field label="Consumption" value={u.airConsumptionM3h} unit="m3/h" />
                                </>
                              )}
                            </div>
                          </div>
                          <div className="space-y-4">
                            <h5 className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] border-l-2 border-slate-200 pl-2">Governance</h5>
                            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                              <Field label="Responsible" value={u.responsibility} highlight="text-brand-600" />
                              <Field label="Point" value={u.connectionPoint} />
                              <Field label="Critical Phase" value={u.requiredBeforePhase} highlight="text-amber-600" />
                              <Field label="Status" value={u.status} />
                            </div>
                          </div>
                        </div>
                     </div>
                   ))}
                </div>
             </div>
           ))}
        </div>
      </div>

      <div className="lg:col-span-4 space-y-6">
         <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5"><Workflow size={80} /></div>
            <div className="relative z-10">
               <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-4 flex items-center gap-2"><Activity size={16} className="text-brand-600" /> Automation Strategy</h3>
               <p className="text-[11px] text-slate-600 leading-relaxed">Defining requirements here creates high-priority work items in the <b>Installation Flow</b>. Utility specifications are locked in flow for consistency.</p>
            </div>
         </div>
      </div>
    </div>
  );
};
