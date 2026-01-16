import React, { useState, useMemo } from 'react';
import { MachinePackage, UtilityRequirement, UtilityCategory, UtilityStatus } from '../types';
import { 
  Plus, 
  Trash2, 
  Zap, 
  Wind, 
  Flame, 
  Droplet, 
  CircleDot, 
  CheckCircle2,
  Settings2,
  Edit2,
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

  const sortedUtilities = useMemo(() => {
    const statusOrder: Record<UtilityStatus, number> = {
      [UtilityStatus.ToDo]: 0,
      [UtilityStatus.Pending]: 1,
      [UtilityStatus.Done]: 2,
      [UtilityStatus.Delayed]: 3
    };

    return utilities
      .map((utility, index) => ({ utility, index }))
      .sort((a, b) => {
        const statusDiff = statusOrder[a.utility.status] - statusOrder[b.utility.status];
        if (statusDiff !== 0) return statusDiff;

        const typeA = a.utility.type || '';
        const typeB = b.utility.type || '';
        const typeDiff = typeA.localeCompare(typeB);
        if (typeDiff !== 0) return typeDiff;

        return a.index - b.index;
      })
      .map(({ utility }) => utility);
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
      <div className="lg:col-span-12 space-y-4">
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
           <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xl animate-in fade-in slide-in-from-top-4 duration-300">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black text-brand-600 uppercase tracking-widest mb-2 pb-1 border-b border-slate-100">General Definition</h3>
                  <FormSelect
                    label="Utility Type"
                    value={form.type}
                    onChange={(v) => setForm(prev => ({ ...prev, type: v as UtilityCategory }))}
                    options={UTILITY_TYPES}
                  />
                  <FormInput
                    label="Name"
                    value={form.name}
                    onChange={(v) => setForm(prev => ({ ...prev, name: v }))}
                    placeholder="e.g. Main Electrical Connection"
                  />
                  <FormInput
                    label="Specification"
                    value={form.specification}
                    onChange={(v) => setForm(prev => ({ ...prev, specification: v }))}
                    placeholder="e.g. 400V, 32A"
                  />
                  <FormInput
                    label="Connection Point"
                    value={form.connectionPoint}
                    onChange={(v) => setForm(prev => ({ ...prev, connectionPoint: v }))}
                    placeholder="e.g. Rear Panel"
                  />
                  <FormSelect
                    label="Responsibility"
                    value={form.responsibility}
                    onChange={(v) => setForm(prev => ({ ...prev, responsibility: v as any }))}
                    options={RESPONSIBILITIES}
                  />
                  <FormSelect
                    label="Required Before Phase"
                    value={form.requiredBeforePhase}
                    onChange={(v) => setForm(prev => ({ ...prev, requiredBeforePhase: v as any }))}
                    options={PHASES}
                  />
                  <FormSelect
                    label="Status"
                    value={form.status}
                    onChange={(v) => setForm(prev => ({ ...prev, status: v as UtilityStatus }))}
                    options={UTILITY_STATUSES}
                  />
                </div>

                <div className="space-y-4">
                  <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 pb-1 border-b border-slate-100">Technical Details</h3>
                  {form.type === 'Electrical Power' && (
                    <>
                      <FormInput
                        label="Voltage (V)"
                        type="number"
                        value={form.voltage}
                        onChange={(v) => setForm(prev => ({ ...prev, voltage: v ? parseFloat(v) : undefined }))}
                      />
                      <FormInput
                        label="Frequency (Hz)"
                        type="number"
                        value={form.hz}
                        onChange={(v) => setForm(prev => ({ ...prev, hz: v ? parseFloat(v) : undefined }))}
                      />
                      <FormInput
                        label="Phase"
                        type="number"
                        value={form.phaseValue}
                        onChange={(v) => setForm(prev => ({ ...prev, phaseValue: v ? parseFloat(v) : undefined }))}
                      />
                      <FormInput
                        label="Consumption (kW)"
                        type="number"
                        value={form.consumptionKw}
                        onChange={(v) => setForm(prev => ({ ...prev, consumptionKw: v ? parseFloat(v) : undefined }))}
                      />
                      <FormInput
                        label="UPS (kVA)"
                        type="number"
                        value={form.upsKva}
                        onChange={(v) => setForm(prev => ({ ...prev, upsKva: v ? parseFloat(v) : undefined }))}
                      />
                    </>
                  )}

                  {form.type === 'Compressed Air' && (
                    <>
                      <FormInput
                        label="Pressure (bar)"
                        type="number"
                        value={form.pressureBar}
                        onChange={(v) => setForm(prev => ({ ...prev, pressureBar: v ? parseFloat(v) : undefined }))}
                      />
                      <FormInput
                        label="Air Consumption (m3/h)"
                        type="number"
                        value={form.airConsumptionM3h}
                        onChange={(v) => setForm(prev => ({ ...prev, airConsumptionM3h: v ? parseFloat(v) : undefined }))}
                      />
                      <FormSelect
                        label="Air Quality"
                        value={form.airQuality}
                        onChange={(v) => setForm(prev => ({ ...prev, airQuality: v as any }))}
                        options={AIR_QUALITY_OPTIONS}
                      />
                    </>
                  )}

                  {(form.type === 'Flammable Gas' || form.type === 'Other Gases') && (
                    <>
                      <FormInput
                        label="Gas Type"
                        value={form.gasType}
                        onChange={(v) => setForm(prev => ({ ...prev, gasType: v }))}
                      />
                      <FormInput
                        label="Gas Consumption (Nm3/h)"
                        type="number"
                        value={form.gasConsumptionNm3h}
                        onChange={(v) => setForm(prev => ({ ...prev, gasConsumptionNm3h: v ? parseFloat(v) : undefined }))}
                      />
                      <FormInput
                        label="Gas Pressure (mbar)"
                        type="number"
                        value={form.gasPressureMbar}
                        onChange={(v) => setForm(prev => ({ ...prev, gasPressureMbar: v ? parseFloat(v) : undefined }))}
                      />
                      <FormSelect
                        label="Gas Supply State"
                        value={form.gasSupplyState}
                        onChange={(v) => setForm(prev => ({ ...prev, gasSupplyState: v as any }))}
                        options={GAS_SUPPLY_STATES}
                      />
                    </>
                  )}

                  {form.type === 'Cooling Water' && (
                    <>
                      <FormInput
                        label="Flow (m3/h)"
                        type="number"
                        value={form.coolingWaterRequirementM3h}
                        onChange={(v) => setForm(prev => ({ ...prev, coolingWaterRequirementM3h: v ? parseFloat(v) : undefined }))}
                      />
                      <FormInput
                        label="Circulation Pressure (bar)"
                        type="number"
                        value={form.circulationPressureBar}
                        onChange={(v) => setForm(prev => ({ ...prev, circulationPressureBar: v ? parseFloat(v) : undefined }))}
                      />
                      <FormInput
                        label="Inlet Temp (C)"
                        type="number"
                        value={form.inletTempC}
                        onChange={(v) => setForm(prev => ({ ...prev, inletTempC: v ? parseFloat(v) : undefined }))}
                      />
                      <FormInput
                        label="Outlet Temp (C)"
                        type="number"
                        value={form.outletTempC}
                        onChange={(v) => setForm(prev => ({ ...prev, outletTempC: v ? parseFloat(v) : undefined }))}
                      />
                    </>
                  )}

                  {form.type === 'Domestic Water' && (
                    <FormInput
                      label="Flow (m3/h)"
                      type="number"
                      value={form.domesticWaterRequirementM3h}
                      onChange={(v) => setForm(prev => ({ ...prev, domesticWaterRequirementM3h: v ? parseFloat(v) : undefined }))}
                    />
                  )}

                  {form.type === 'Exhaust / Ventilation' && (
                    <>
                      <FormInput
                        label="Chimney Outlet Size"
                        value={form.chimneyOutletSize}
                        onChange={(v) => setForm(prev => ({ ...prev, chimneyOutletSize: v }))}
                      />
                      <FormInput
                        label="Exhaust Gas"
                        value={form.exhaustGas}
                        onChange={(v) => setForm(prev => ({ ...prev, exhaustGas: v }))}
                      />
                      <FormInput
                        label="Exhaust Max Temp (C)"
                        type="number"
                        value={form.exhaustMaxTempC}
                        onChange={(v) => setForm(prev => ({ ...prev, exhaustMaxTempC: v ? parseFloat(v) : undefined }))}
                      />
                      <FormSelect
                        label="Insulation Required"
                        value={form.insulationRequired}
                        onChange={(v) => setForm(prev => ({ ...prev, insulationRequired: v as any }))}
                        options={INSULATION_OPTIONS}
                      />
                    </>
                  )}

                  {form.type === 'Drainage' && (
                    <>
                      <FormInput
                        label="Drained Fluid"
                        value={form.drainedFluid}
                        onChange={(v) => setForm(prev => ({ ...prev, drainedFluid: v }))}
                      />
                      <FormInput
                        label="Drainage Outlet Description"
                        value={form.drainageOutletDesc}
                        onChange={(v) => setForm(prev => ({ ...prev, drainageOutletDesc: v }))}
                      />
                    </>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <FormInput
                  label="Notes"
                  value={form.notes}
                  onChange={(v) => setForm(prev => ({ ...prev, notes: v }))}
                  placeholder="Additional notes..."
                  area
                />
              </div>

              <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button onClick={() => { setIsAdding(false); setEditingId(null); }} className="px-6 py-2 text-[10px] font-bold text-slate-400 uppercase hover:text-slate-900 transition-colors">Cancel</button>
                <button onClick={handleSave} className="bg-slate-900 text-white px-8 py-2 rounded-lg font-bold text-[10px] uppercase">Confirm</button>
              </div>
           </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedUtilities.map(u => (
            <div key={u.id} className={`bg-white border rounded-xl p-4 hover:bg-slate-50 transition-all group relative overflow-hidden ${u.status === UtilityStatus.Done ? 'border-emerald-500/30 shadow-emerald-50/50' : 'border-slate-200 shadow-sm'}`}>
              <div className="flex justify-between items-start mb-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded ${u.type === 'Electrical Power' ? 'bg-amber-500/10 text-amber-600' : 'bg-blue-500/10 text-blue-600'}`}>
                    <UtilityIcon type={u.type} />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-slate-900 group-hover:text-brand-600 transition-colors uppercase tracking-tight">{u.name}</h4>
                    <p className="text-[10px] text-slate-500 font-bold uppercase">Infrastructure Reference</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={u.status} />
                  {!isManagedByLibrary && (
                    <>
                      <button onClick={() => { setEditingId(u.id); setForm(u); }} className="p-2 text-slate-400 hover:text-brand-600 transition-colors"><Edit2 size={14} /></button>
                      <button onClick={() => handleDelete(u.id)} className="p-2 text-slate-400 hover:text-rose-600 transition-colors"><Trash2 size={14} /></button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-4">
                  <h5 className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] border-l-2 border-slate-200 pl-2">Technical Parameters</h5>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                    {u.type === 'Electrical Power' ? (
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
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2">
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

    </div>
  );
};

const FormInput = ({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  area = false
}: {
  label: string;
  value: any;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  area?: boolean;
}) => (
  <div>
    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">{label}</label>
    {area ? (
      <textarea
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-slate-50 border border-slate-200 rounded p-2.5 text-[11px] text-slate-900 outline-none focus:border-brand-600 transition-all resize-none h-20 placeholder:text-slate-400"
      />
    ) : (
      <input
        type={type}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-slate-50 border border-slate-200 rounded p-2.5 text-[11px] text-slate-900 outline-none focus:border-brand-600 transition-all placeholder:text-slate-400"
      />
    )}
  </div>
);

const FormSelect = ({
  label,
  value,
  onChange,
  options
}: {
  label: string;
  value: any;
  onChange: (value: string) => void;
  options: string[];
}) => (
  <div>
    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">{label}</label>
    <select
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-slate-50 border border-slate-200 rounded p-2.5 text-[11px] text-slate-900 outline-none focus:border-brand-600 transition-all"
    >
      <option value="">Select...</option>
      {options.map(option => (
        <option key={option} value={option}>{option}</option>
      ))}
    </select>
  </div>
);
