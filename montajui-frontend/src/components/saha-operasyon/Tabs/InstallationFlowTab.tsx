import React, { useState, useMemo, useEffect } from 'react';
import { 
  MachinePackage, 
  FlowStep, 
  StepStatus, 
} from '../types';
import { formatDate } from '../utils';
import { 
  Activity,
  Zap,
  Hammer,
  BarChart3,
  Calendar,
  AlertCircle,
  User,
  Lock,
  Edit2,
  Trash2,
  CalendarDays,
  Plus,
  AlertTriangle,
  X,
  MoreVertical,
  Check
} from 'lucide-react';

export const InstallationFlowTab: React.FC<{ data: MachinePackage }> = ({ data }) => {
  const [items, setItems] = useState<FlowStep[]>([]);
  const [nextWeekFocus, setNextWeekFocus] = useState(data.nextWeekFocus);
  const [isEditMode, setIsEditMode] = useState(false);

  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    mode: 'add' | 'edit';
    item?: Partial<FlowStep>;
  }>({ isOpen: false, mode: 'add' });

  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const existingItems = data.flowPhases.flatMap(ph => ph.steps);
    const utilityItems: FlowStep[] = data.utilities.map(u => ({
      id: `u-${u.id}`,
      name: u.name, 
      category: 'Utility Bağlantısı',
      status: u.ready ? StepStatus.Done : StepStatus.Todo,
      assignee: u.responsibility === 'Customer' ? 'Müşteri Ekipleri' : (data.master.responsibleEngineer || 'Atanmamış'),
      startDate: data.master.targetStartDate,
      dueDate: data.master.targetFinishDate,
      notes: `${u.specification} | Konum: ${u.connectionPoint}`,
      utilityId: u.id,
      isManual: false
    }));

    const merged = [
      ...existingItems.filter(s => !s.utilityId),
      ...utilityItems
    ];

    setItems(merged);
  }, [data.flowPhases, data.utilities, data.master.targetStartDate, data.master.targetFinishDate, data.master.responsibleEngineer]);

  const stats = useMemo(() => {
    const total = items.length;
    if (total === 0) return { overall: 0, done: 0, blocked: 0, categories: {} as Record<string, { total: number, done: number }> };
    
    const done = items.filter(i => i.status === StepStatus.Done).length;
    const blocked = items.filter(i => i.status === StepStatus.Blocked).length;
    
    const categories: Record<string, { total: number, done: number }> = {};
    items.forEach(i => {
      if (!categories[i.category]) categories[i.category] = { total: 0, done: 0 };
      categories[i.category].total++;
      if (i.status === StepStatus.Done) categories[i.category].done++;
    });

    return { 
      overall: Math.round((done / total) * 100), 
      done, 
      blocked, 
      categories 
    };
  }, [items]);

  const activeBlocker = useMemo(() => data.blockerLog.find(b => !b.resolved), [data.blockerLog]);

  const handleOpenAddModal = () => {
    setModalState({
      isOpen: true,
      mode: 'add',
      item: {
        category: 'Kurulum',
        status: StepStatus.Todo,
        startDate: new Date().toISOString().split('T')[0],
        dueDate: new Date().toISOString().split('T')[0],
        assignee: 'Atanmamış',
        isManual: true
      }
    });
  };

  const handleOpenEditModal = (item: FlowStep) => {
    setModalState({
      isOpen: true,
      mode: 'edit',
      item: { ...item }
    });
  };

  const handleSaveItem = (formData: Partial<FlowStep>) => {
    if (!formData.name || !formData.category) {
      alert("Name and Category are required.");
      return;
    }

    if (modalState.mode === 'add') {
      const newItem: FlowStep = {
        ...formData,
        id: `manual-${Date.now()}`,
      } as FlowStep;
      setItems(prev => [...prev, newItem]);
    } else {
      setItems(prev => prev.map(i => i.id === formData.id ? { ...i, ...formData } as FlowStep : i));
    }
    setModalState({ isOpen: false, mode: 'add' });
  };

  const confirmDelete = () => {
    if (deleteId) {
      setItems(prev => prev.filter(i => i.id !== deleteId));
      setDeleteId(null);
    }
  };

  const CategoryBadge = ({ category }: { category: string }) => {
    const styles: Record<string, string> = {
      'Kurulum': 'bg-slate-900 text-white border-slate-950',
      'Utility Bağlantısı': 'bg-amber-100 text-amber-800 border-amber-200',
      'Devreye Alma': 'bg-emerald-100 text-emerald-800 border-emerald-200',
      'Proses': 'bg-purple-100 text-purple-800 border-purple-200'
    };
    const style = styles[category] || 'bg-slate-100 text-slate-500 border-slate-200';
    return (
      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase border whitespace-nowrap ${style}`}>
        {category}
      </span>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full relative">
      <div className="lg:col-span-9 flex flex-col space-y-4">
        <div className="flex justify-between items-center mb-2">
           <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-widest flex items-center gap-2">
                 <Activity size={16} className="text-brand-600" /> Installation Flow
              </h2>
              <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-tighter">Workflow Management & Execution Tracking</p>
           </div>
           <div className="flex gap-3">
              <button 
                onClick={() => setIsEditMode(!isEditMode)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-[10px] uppercase transition-all shadow-md border
                  ${isEditMode 
                    ? 'bg-amber-600 text-white border-amber-700' 
                    : 'bg-white text-slate-500 border-slate-200 hover:text-slate-900'
                  }`}
              >
                 {isEditMode ? <Edit2 size={14} /> : <Lock size={14} />}
                 {isEditMode ? 'EDIT MODE' : 'READ-ONLY'}
              </button>
              <button 
                onClick={handleOpenAddModal}
                disabled={!isEditMode}
                className={`px-4 py-2 rounded-lg font-bold text-[10px] uppercase shadow-md flex items-center gap-2 transition-all active:scale-95
                  ${isEditMode 
                    ? 'bg-slate-900 hover:bg-slate-800 text-white' 
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                  }`}
              >
                 <Plus size={14} /> NEW WORK ITEM
              </button>
           </div>
        </div>

        {activeBlocker && (
          <div className="bg-rose-50 border border-rose-100 rounded-lg p-4 flex items-center justify-between shadow-sm animate-in slide-in-from-top-2">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center">
                <AlertTriangle className="text-rose-600" size={24} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-rose-600 uppercase tracking-widest">Active Blocker</p>
                <p className="text-sm font-bold text-slate-900">{activeBlocker.type.replace('_', ' ')}: {activeBlocker.note}</p>
                <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-tight font-mono">
                  Started: {formatDate(activeBlocker.startDate)}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-3 pb-20">
          {items.map((item) => {
            const isDone = item.status === StepStatus.Done;
            const isAuto = item.utilityId !== undefined;

            return (
              <div 
                key={item.id} 
                className={`bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-900 transition-all group relative overflow-hidden ${isDone ? 'opacity-60 bg-slate-50' : ''}`}
              >
                <div className="flex gap-5 mb-4 items-start">
                  <div className={`p-3 rounded-lg bg-slate-50 shrink-0 mt-1 ${isDone ? 'text-emerald-600' : 'text-slate-900'}`}>
                    {isAuto ? <Zap size={20} /> : <Hammer size={20} />}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-3">
                           <h3 className="text-lg font-bold text-slate-900 leading-tight">{item.name}</h3>
                           {isAuto && (
                             <span className="bg-slate-100 text-slate-500 text-[8px] font-black uppercase px-1.5 py-0.5 rounded border border-slate-200 flex items-center gap-1">
                               <Lock size={8} /> Auto-generated
                             </span>
                           )}
                        </div>
                        {item.notes && <p className="text-[12px] text-slate-500 mt-1 font-medium">{item.notes}</p>}
                      </div>
                      
                      {isEditMode && (
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                           <button 
                             onClick={() => handleOpenEditModal(item)}
                             className="p-2 text-slate-400 hover:text-slate-900 transition-colors bg-slate-50 rounded-lg border border-slate-200"
                           >
                             <Edit2 size={14} />
                           </button>
                           {!isAuto && (
                             <button 
                               onClick={() => setDeleteId(item.id)}
                               className="p-2 text-slate-400 hover:text-rose-600 transition-colors bg-slate-50 rounded-lg border border-slate-200"
                             >
                               <Trash2 size={14} />
                             </button>
                           )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pl-[60px] border-t border-slate-100 pt-4">
                  <MetaBlock label="Category" value={item.category} component={<CategoryBadge category={item.category} />} />
                  <MetaBlock label="Status" value={item.status} component={
                    <span className={`text-[10px] font-black uppercase ${
                      item.status === StepStatus.Done ? 'text-emerald-600' : 
                      item.status === StepStatus.Blocked ? 'text-rose-600' : 
                      item.status === StepStatus.Wip ? 'text-brand-600' : 'text-slate-400'
                    }`}>
                       {item.status}
                    </span>
                  } />
                  <MetaBlock label="Assignee" value={item.assignee} />
                  <MetaBlock label="Timeline" value={`${formatDate(item.startDate)} - ${formatDate(item.dueDate)}`} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-3 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm relative overflow-hidden">
           <div className="absolute top-0 right-0 p-4 opacity-5"><BarChart3 size={80} /></div>
           <div className="relative z-10">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Completion Progress</p>
              <div className="flex items-baseline gap-2">
                 <span className="text-4xl font-black text-slate-900">{stats.overall}%</span>
                 <span className="text-xs font-bold text-slate-400 uppercase">Done</span>
              </div>
              <div className="w-full bg-slate-100 h-3 rounded-full mt-4 overflow-hidden border border-slate-200">
                 <div className="h-full bg-slate-900 transition-all duration-1000" style={{ width: `${stats.overall}%` }} />
              </div>
           </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
           <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
              <Calendar size={18} className="text-brand-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest">Weekly Report Summary</h3>
           </div>
           <div className="p-5 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                 <MetricBox label="Items Done" value={stats.done} total={items.length} />
                 <MetricBox label="Blocked" value={stats.blocked} color={stats.blocked > 0 ? 'text-rose-600' : 'text-emerald-600'} />
              </div>

              <div className="space-y-3">
                 <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-1">Progress by Category</h4>
                 {(Object.entries(stats.categories) as [string, { total: number; done: number }][]).map(([cat, catData]) => {
                    const perc = Math.round((catData.done / catData.total) * 100);
                    return (
                       <div key={cat} className="space-y-1">
                          <div className="flex justify-between text-[10px] font-bold">
                             <span className="text-slate-600 truncate pr-2">{cat}</span>
                             <span className="text-slate-900">{perc}%</span>
                          </div>
                          <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden"><div className="h-full bg-slate-300" style={{ width: `${perc}%` }} /></div>
                       </div>
                    );
                 })}
              </div>

              <div>
                 <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Next Week Focus</label>
                 <textarea 
                    value={nextWeekFocus}
                    onChange={(e) => setNextWeekFocus(e.target.value)}
                    placeholder="Set weekly goals..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-[11px] text-slate-900 h-24 resize-none outline-none focus:border-brand-600 transition-all font-medium"
                 />
              </div>
           </div>
        </div>
      </div>

      {modalState.isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
           <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                 <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                    {modalState.mode === 'add' ? <Plus size={16} className="text-brand-600" /> : <Edit2 size={16} className="text-brand-600" />}
                    {modalState.mode === 'add' ? 'Add Work Item' : 'Edit Work Item'}
                 </h3>
                 <button onClick={() => setModalState({ ...modalState, isOpen: false })} className="text-slate-400 hover:text-slate-900 transition-colors"><X size={20} /></button>
              </div>
              
              <div className="p-6 space-y-5">
                 <div className="space-y-4">
                    <FormInput 
                      label="Item Name" 
                      value={modalState.item?.name} 
                      onChange={(v) => setModalState({ ...modalState, item: { ...modalState.item, name: v } })} 
                      disabled={modalState.item?.utilityId !== undefined}
                    />
                    
                    <div className="grid grid-cols-2 gap-4">
                       <FormSelect 
                         label="Category" 
                         value={modalState.item?.category} 
                         onChange={(v) => setModalState({ ...modalState, item: { ...modalState.item, category: v } })} 
                         options={['Kurulum', 'Utility Bağlantısı', 'Devreye Alma', 'Proses']}
                         disabled={modalState.item?.utilityId !== undefined}
                       />
                       <FormSelect 
                         label="Status" 
                         value={modalState.item?.status} 
                         onChange={(v) => setModalState({ ...modalState, item: { ...modalState.item, status: v as StepStatus } })} 
                         options={Object.values(StepStatus)} 
                       />
                    </div>

                    <FormInput 
                      label="Assignee" 
                      value={modalState.item?.assignee} 
                      onChange={(v) => setModalState({ ...modalState, item: { ...modalState.item, assignee: v } })} 
                    />

                    <div className="grid grid-cols-2 gap-4">
                       <FormInput 
                         label="Start Date" 
                         type="date" 
                         value={modalState.item?.startDate} 
                         onChange={(v) => setModalState({ ...modalState, item: { ...modalState.item, startDate: v } })} 
                       />
                       <FormInput 
                         label="Due Date" 
                         type="date" 
                         value={modalState.item?.dueDate} 
                         onChange={(v) => setModalState({ ...modalState, item: { ...modalState.item, dueDate: v } })} 
                       />
                    </div>

                    <FormInput 
                      label="Description / Notes" 
                      area 
                      value={modalState.item?.notes} 
                      onChange={(v) => setModalState({ ...modalState, item: { ...modalState.item, notes: v } })} 
                    />
                 </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
                 <button 
                   onClick={() => setModalState({ ...modalState, isOpen: false })} 
                   className="px-4 py-2 text-[11px] font-black text-slate-400 uppercase hover:text-slate-900 transition-colors"
                 >
                   Cancel
                 </button>
                 <button 
                   onClick={() => handleSaveItem(modalState.item!)}
                   className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2 rounded-lg font-black text-[11px] uppercase shadow-lg transition-all"
                 >
                   {modalState.mode === 'add' ? 'Confirm Addition' : 'Save Changes'}
                 </button>
              </div>
           </div>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 bg-slate-900/40 z-[110] flex items-center justify-center p-4">
           <div className="bg-white border border-rose-100 rounded-2xl shadow-2xl w-full max-sm overflow-hidden animate-in zoom-in-95 duration-200">
              <div className="p-6 text-center">
                 <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Trash2 size={32} />
                 </div>
                 <h3 className="text-lg font-bold text-slate-900 mb-2">Delete Work Item?</h3>
                 <p className="text-xs text-slate-500 leading-relaxed">This will remove the item from the machine's Installation Flow. This cannot be undone.</p>
              </div>
              <div className="grid grid-cols-2 border-t border-slate-100">
                 <button onClick={() => setDeleteId(null)} className="py-4 text-[11px] font-black text-slate-500 uppercase border-r border-slate-100 hover:bg-slate-50 transition-colors">Cancel</button>
                 <button onClick={confirmDelete} className="py-4 text-[11px] font-black text-rose-600 uppercase hover:bg-rose-50 transition-colors">Delete</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

const MetaBlock = ({ label, value, component }: { label: string, value: string, component?: React.ReactNode }) => (
  <div className="flex flex-col gap-1">
    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
    {component ? component : <span className="text-[11px] font-bold text-slate-900">{value || '—'}</span>}
  </div>
);

const MetricBox = ({ label, value, total, color }: { label: string, value: number, total?: number, color?: string }) => (
  <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
    <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">{label}</span>
    <span className={`text-2xl font-mono font-bold ${color || 'text-slate-900'}`}>
      {value}{total !== undefined && <span className="text-xs font-normal text-slate-400 ml-1">/ {total}</span>}
    </span>
  </div>
);

const FormInput = ({ label, value, onChange, type = "text", area = false, disabled = false }: { label: string, value: any, onChange: (v: string) => void, type?: string, area?: boolean, disabled?: boolean }) => (
  <div className={disabled ? 'opacity-60' : ''}>
    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">{label}</label>
    {area ? (
      <textarea 
        value={value || ''} 
        onChange={(e) => onChange(e.target.value)} 
        disabled={disabled}
        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-[12px] text-slate-900 outline-none focus:border-brand-600 h-24 resize-none transition-all" 
      />
    ) : (
      <input 
        type={type} 
        value={value || ''} 
        onChange={(e) => onChange(e.target.value)} 
        disabled={disabled}
        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-[12px] text-slate-900 outline-none focus:border-brand-600 transition-all" 
      />
    )}
  </div>
);

const FormSelect = ({ label, value, onChange, options, disabled = false }: { label: string, value: any, onChange: (v: string) => void, options: string[], disabled?: boolean }) => (
  <div className={disabled ? 'opacity-60' : ''}>
    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">{label}</label>
    <select 
      value={value} 
      onChange={(e) => onChange(e.target.value)} 
      disabled={disabled}
      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-[12px] text-slate-900 outline-none focus:border-brand-600 transition-all appearance-none"
    >
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  </div>
);
