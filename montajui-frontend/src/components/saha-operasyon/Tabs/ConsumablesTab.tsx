import React, { useState } from 'react';
import { MachinePackage, ConsumableItem, RepkonConfirmationStatus } from '../types';
import { 
  Plus, 
  Trash2, 
  Edit2, 
  Droplet, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  FileText, 
  Info,
  ChevronRight,
  PackageSearch,
  Library
} from 'lucide-react';

const REPKON_STATUSES: RepkonConfirmationStatus[] = ['Pending', 'Approved', 'Rejected'];

const StatusBadge = ({ status }: { status: RepkonConfirmationStatus }) => {
  const styles: Record<RepkonConfirmationStatus, string> = {
    'Approved': 'bg-emerald-100 text-emerald-800 border-emerald-200',
    'Pending': 'bg-amber-100 text-amber-800 border-amber-200',
    'Rejected': 'bg-rose-100 text-rose-800 border-rose-200',
  };
  const icons: Record<RepkonConfirmationStatus, React.ReactNode> = {
    'Approved': <CheckCircle2 size={10} />,
    'Pending': <Clock size={10} />,
    'Rejected': <XCircle size={10} />,
  };
  return (
    <span className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-black border uppercase ${styles[status]}`}>
      {icons[status]}
      {status}
    </span>
  );
};

export const ConsumablesTab: React.FC<{ data: MachinePackage }> = ({ data }) => {
  const [items, setItems] = useState<ConsumableItem[]>(data.consumables);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const isManagedByLibrary = data.templateId !== undefined;

  const [form, setForm] = useState<Partial<ConsumableItem>>({
    category: '',
    firstFillingQty: '',
    consumptionDuringOperation: '',
    specifications: '',
    brandExamples: '',
    sdsPiRef: '',
    customerSuggestions: '',
    repkonConfirmation: 'Pending'
  });

  const handleSave = () => {
    if (isManagedByLibrary) return;
    if (!form.category) {
      alert("Category is required.");
      return;
    }

    if (editingId) {
      setItems(prev => prev.map(item => item.id === editingId ? { ...item, ...form } as ConsumableItem : item));
      setEditingId(null);
    } else {
      const newItem: ConsumableItem = {
        ...form,
        id: `c-${Date.now()}`,
      } as ConsumableItem;
      setItems(prev => [...prev, newItem]);
      setIsAdding(false);
    }
    setForm({
      category: '',
      firstFillingQty: '',
      consumptionDuringOperation: '',
      specifications: '',
      brandExamples: '',
      sdsPiRef: '',
      customerSuggestions: '',
      repkonConfirmation: 'Pending'
    });
  };

  const handleDelete = (id: string) => {
    if (isManagedByLibrary) return;
    if (window.confirm("Are you sure you want to delete this consumable entry?")) {
      setItems(prev => prev.filter(item => item.id !== id));
    }
  };

  const startEdit = (item: ConsumableItem) => {
    if (isManagedByLibrary) return;
    setEditingId(item.id);
    setForm(item);
    setIsAdding(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-widest flex items-center gap-2">
            <Droplet size={16} className="text-brand-600" /> Consumables
          </h2>
          <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-tighter font-semibold">Definition of Oils, Greases and Chemical Agents</p>
        </div>
        
        <div className="flex items-center gap-4">
          {isManagedByLibrary && (
             <span className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase tracking-widest">
               <Library size={12} /> Machine Library tarafından yönetilir
             </span>
          )}
          {!isAdding && !editingId && !isManagedByLibrary && (
            <button 
              onClick={() => setIsAdding(true)}
              className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-bold text-[10px] uppercase shadow-md flex items-center gap-2 transition-all active:scale-95"
            >
              <Plus size={14} /> Add Consumable
            </button>
          )}
        </div>
      </div>

      {(isAdding || editingId) && !isManagedByLibrary && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xl animate-in fade-in slide-in-from-top-4 duration-300">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
              <div className="space-y-4">
                 <h3 className="text-[10px] font-black text-brand-600 uppercase tracking-widest mb-2 pb-1 border-b border-slate-100">Basic Information</h3>
                 <FormInput label="Category (Required)" value={form.category} onChange={(v) => setForm(p => ({ ...p, category: v }))} placeholder="e.g. Hydraulic Oil, Grease" />
                 <FormInput label="First Filling/Usage Quantity" value={form.firstFillingQty} onChange={(v) => setForm(p => ({ ...p, firstFillingQty: v }))} placeholder="e.g. 150 Liters" />
                 <FormInput label="Consumption Amount During Operation" value={form.consumptionDuringOperation} onChange={(v) => setForm(p => ({ ...p, consumptionDuringOperation: v }))} placeholder="e.g. 2L per month" />
                 <FormSelect label="Repkon Confirmation" value={form.repkonConfirmation} onChange={(v) => setForm(p => ({ ...p, repkonConfirmation: v as any }))} options={REPKON_STATUSES} />
              </div>

              <div className="space-y-4">
                 <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 pb-1 border-b border-slate-100">Specifications & References</h3>
                 <FormInput label="Consumable Specifications" value={form.specifications} onChange={(v) => setForm(p => ({ ...p, specifications: v }))} placeholder="Viscosity, standard, etc." area />
                 <FormInput label="Brand Examples" value={form.brandExamples} onChange={(v) => setForm(p => ({ ...p, brandExamples: v }))} placeholder="Mobil, Shell, Castrol..." area />
                 <FormInput label="SDS/PI Ref #" value={form.sdsPiRef} onChange={(v) => setForm(p => ({ ...p, sdsPiRef: v }))} placeholder="Doc Reference" />
                 <FormInput label="Customer Suggestions" value={form.customerSuggestions} onChange={(v) => setForm(p => ({ ...p, customerSuggestions: v }))} placeholder="Alternative products..." area />
              </div>
           </div>
           
           <div className="mt-8 flex justify-end gap-3 border-t border-slate-100 pt-6">
              <button 
                onClick={() => { setIsAdding(false); setEditingId(null); setForm({ repkonConfirmation: 'Pending' }); }} 
                className="px-6 py-2 text-[10px] font-bold text-slate-500 uppercase hover:text-slate-900 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleSave} 
                className="bg-slate-900 hover:bg-slate-800 text-white px-8 py-2 rounded-lg font-bold text-[10px] uppercase shadow-md transition-all"
              >
                {editingId ? 'Save Changes' : 'Confirm Entry'}
              </button>
           </div>
        </div>
      )}

      <div className="space-y-4">
        {items.map(item => (
          <div 
            key={item.id} 
            className="bg-white border border-slate-200 rounded-xl p-6 hover:bg-slate-50 transition-all group relative overflow-hidden shadow-sm"
          >
            <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded bg-brand-50 text-brand-600">
                  <PackageSearch size={20} />
                </div>
                <div>
                  <h4 className="text-base font-bold text-slate-900 group-hover:text-brand-600 transition-colors uppercase tracking-tight">{item.category}</h4>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Material ID: {item.id}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={item.repkonConfirmation} />
                {!isManagedByLibrary && (
                  <>
                    <button onClick={() => startEdit(item)} className="p-2 text-slate-400 hover:text-brand-600 transition-colors"><Edit2 size={14} /></button>
                    <button onClick={() => handleDelete(item.id)} className="p-2 text-slate-400 hover:text-rose-600 transition-colors"><Trash2 size={14} /></button>
                  </>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <h5 className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] border-l-2 border-brand-200 pl-2">Consumption Profile</h5>
                <div className="grid grid-cols-1 gap-y-3">
                  <Field label="Category" value={item.category} highlight="text-slate-900" />
                  <Field label="First Filling/Usage Quantity" value={item.firstFillingQty} />
                  <Field label="Consumption Amount During Operation" value={item.consumptionDuringOperation} />
                </div>
              </div>

              <div className="space-y-4">
                <h5 className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] border-l-2 border-slate-200 pl-2">Technical Details</h5>
                <div className="grid grid-cols-1 gap-y-3">
                  <Field label="Consumable Specifications" value={item.specifications} />
                  <Field label="Brand Examples" value={item.brandExamples} />
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="SDS/PI Ref #" value={item.sdsPiRef} highlight="text-brand-600 font-mono" />
                    <Field label="Confirmation" value={item.repkonConfirmation} />
                  </div>
                  <Field label="Customer Suggestions" value={item.customerSuggestions} />
                </div>
              </div>
            </div>
            
            <div className="mt-6 pt-4 border-t border-slate-100 text-[10px] text-slate-400 flex items-center gap-2 italic uppercase tracking-tight font-medium">
               <Info size={12} className="shrink-0 text-slate-300" /> Note: This data serves as the Single Source of Truth for the project consumables.
            </div>
          </div>
        ))}

        {items.length === 0 && !isAdding && (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl">
            <PackageSearch size={48} className="mb-4 opacity-20" />
            <p className="text-sm italic uppercase tracking-widest font-bold">No consumables defined.</p>
            {!isManagedByLibrary && (
              <button onClick={() => setIsAdding(true)} className="mt-4 text-brand-600 text-xs font-bold uppercase hover:text-brand-700 transition-colors">+ Add New Material</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const Field = ({ label, value, unit, highlight }: { label: string, value: any, unit?: string, highlight?: string }) => (
  <div className="flex flex-col">
    <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider mb-0.5">{label}</span>
    <span className={`text-[11px] font-bold leading-relaxed ${highlight || 'text-slate-700'}`}>
      {value || value === 0 ? `${value}${unit ? ` ${unit}` : ''}` : '—'}
    </span>
  </div>
);

const FormInput = ({ label, value, onChange, placeholder, type = "text", area = false }: { label: string, value: any, onChange: (v: string) => void, placeholder?: string, type?: string, area?: boolean }) => (
  <div>
    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">{label}</label>
    {area ? (
      <textarea 
        value={value || ''} 
        onChange={(e) => onChange(e.target.value)} 
        placeholder={placeholder} 
        className="w-full bg-slate-50 border border-slate-200 rounded p-2.5 text-[11px] text-slate-900 outline-none focus:border-brand-600 h-20 resize-none transition-all placeholder:text-slate-400" 
      />
    ) : (
      <input 
        type={type} 
        value={value || ''} 
        onChange={(e) => onChange(e.target.value)} 
        placeholder={placeholder} 
        className="w-full bg-slate-50 border border-slate-200 rounded p-2.5 text-[11px] text-slate-900 outline-none focus:border-brand-600 transition-all placeholder:text-slate-400" 
      />
    )}
  </div>
);

const FormSelect = ({ label, value, onChange, options }: { label: string, value: any, onChange: (v: string) => void, options: string[] }) => (
  <div>
    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">{label}</label>
    <select 
      value={value} 
      onChange={(e) => onChange(e.target.value)} 
      className="w-full bg-slate-50 border border-slate-200 rounded p-2.5 text-[11px] text-slate-900 outline-none focus:border-brand-600 transition-all"
    >
      <option value="">Select Option...</option>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  </div>
);
