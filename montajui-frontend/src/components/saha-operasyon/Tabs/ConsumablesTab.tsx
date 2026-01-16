import React, { useEffect, useMemo, useState } from 'react';
import { MachinePackage, ConsumableItem, RepkonConfirmationStatus } from '../types';
import {
  Plus,
  Trash2,
  Edit2,
  Droplet,
  CheckCircle2,
  XCircle,
  Clock,
  Library,
  Search,
  Check,
  X
} from 'lucide-react';

const REPKON_STATUSES: RepkonConfirmationStatus[] = ['Pending', 'Approved', 'Rejected'];

const StatusBadge = ({ status }: { status: RepkonConfirmationStatus }) => {
  const styles: Record<RepkonConfirmationStatus, string> = {
    Approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Pending: 'bg-amber-100 text-amber-800 border-amber-200',
    Rejected: 'bg-rose-100 text-rose-800 border-rose-200',
  };
  const icons: Record<RepkonConfirmationStatus, React.ReactNode> = {
    Approved: <CheckCircle2 size={10} />,
    Pending: <Clock size={10} />,
    Rejected: <XCircle size={10} />,
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-black border uppercase ${styles[status]}`}>
      {icons[status]}
      {status}
    </span>
  );
};

const PAGE_SIZE = 50;

export const ConsumablesTab: React.FC<{ data: MachinePackage }> = ({ data }) => {
  const [items, setItems] = useState<ConsumableItem[]>(data.consumables);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ConsumableItem | null>(null);
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<'none' | 'category' | 'repkon' | 'sds'>('none');
  const [page, setPage] = useState(1);

  const isManagedByLibrary = data.templateId !== undefined;

  const buildEmptyItem = (): ConsumableItem => ({
    id: 'new',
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
    if (!draft || !draft.category) {
      alert('Category is required.');
      return;
    }

    if (editingId === 'new') {
      const newItem: ConsumableItem = {
        ...draft,
        id: `c-${Date.now()}`
      };
      setItems(prev => [newItem, ...prev]);
    } else {
      setItems(prev => prev.map(item => (item.id === editingId ? { ...item, ...draft } : item)));
    }
    setEditingId(null);
    setDraft(null);
  };

  const handleDelete = (id: string) => {
    if (isManagedByLibrary) return;
    if (window.confirm('Are you sure you want to delete this consumable entry?')) {
      setItems(prev => prev.filter(item => item.id !== id));
    }
  };

  const startEdit = (item: ConsumableItem) => {
    if (isManagedByLibrary) return;
    setEditingId(item.id);
    setDraft({ ...item });
  };

  const handleAdd = () => {
    if (isManagedByLibrary) return;
    setEditingId('new');
    setDraft(buildEmptyItem());
  };

  const handleCancel = () => {
    setEditingId(null);
    setDraft(null);
  };

  const updateDraft = (updates: Partial<ConsumableItem>) => {
    setDraft(prev => (prev ? { ...prev, ...updates } : prev));
  };

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    const base = query
      ? items.filter(item => (
          item.category.toLowerCase().includes(query) ||
          item.specifications.toLowerCase().includes(query) ||
          item.brandExamples.toLowerCase().includes(query) ||
          item.sdsPiRef.toLowerCase().includes(query)
        ))
      : items;

    if (sortKey === 'none') return base;

    const sorted = [...base].sort((a, b) => {
      if (sortKey === 'category') return a.category.localeCompare(b.category);
      if (sortKey === 'repkon') return a.repkonConfirmation.localeCompare(b.repkonConfirmation);
      return a.sdsPiRef.localeCompare(b.sdsPiRef);
    });
    return sorted;
  }, [items, search, sortKey]);

  useEffect(() => {
    setPage(1);
  }, [search, sortKey, items.length]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const pagedItems = filteredItems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleAutoGrow = (event: React.FormEvent<HTMLTextAreaElement>) => {
    const target = event.currentTarget;
    target.style.height = 'auto';
    target.style.height = `${target.scrollHeight}px`;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-widest flex items-center gap-2">
            <Droplet size={16} className="text-brand-600" /> Consumables
          </h2>
          <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-tighter font-semibold">
            Definition of Oils, Greases and Chemical Agents
          </p>
        </div>

        <div className="flex items-center gap-4">
          {isManagedByLibrary && (
            <span className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase tracking-widest">
              <Library size={12} /> Machine Library tarafından yönetilir
            </span>
          )}
          {!editingId && !isManagedByLibrary && (
            <button
              onClick={handleAdd}
              className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-bold text-[10px] uppercase shadow-md flex items-center gap-2 transition-all active:scale-95"
            >
              <Plus size={14} /> Add Consumable
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="relative w-full md:max-w-md">
            <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by Category, Specification, Brand, SDS/PI Ref #"
              className="w-full bg-slate-50 border border-slate-200 rounded-md pl-8 pr-3 py-2 text-xs text-slate-900 outline-none focus:border-brand-600"
            />
          </div>
          <div className="flex items-center gap-3 text-[10px] font-bold uppercase text-slate-400">
            <span>{filteredItems.length} items</span>
            <select
              value={sortKey}
              onChange={(event) => setSortKey(event.target.value as typeof sortKey)}
              className="bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-[10px] text-slate-700 outline-none focus:border-brand-600"
            >
              <option value="none">Sort: Default</option>
              <option value="category">Sort: Category</option>
              <option value="repkon">Sort: Repkon Confirmation</option>
              <option value="sds">Sort: SDS/PI Ref #</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          {editingId === 'new' && draft && (
            <ConsumableCard
              item={draft}
              isEditing
              onEdit={startEdit}
              onDelete={handleDelete}
              onSave={handleSave}
              onCancel={handleCancel}
              onUpdate={updateDraft}
              isManagedByLibrary={isManagedByLibrary}
              onAutoGrow={handleAutoGrow}
            />
          )}

          {pagedItems.map(item => (
            <ConsumableCard
              key={item.id}
              item={editingId === item.id && draft ? draft : item}
              isEditing={editingId === item.id}
              onEdit={startEdit}
              onDelete={handleDelete}
              onSave={handleSave}
              onCancel={handleCancel}
              onUpdate={updateDraft}
              isManagedByLibrary={isManagedByLibrary}
              onAutoGrow={handleAutoGrow}
            />
          ))}

          {pagedItems.length === 0 && (
            <div className="py-8 flex flex-col items-center justify-center text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
              <p className="text-xs uppercase tracking-widest font-bold">No consumables found.</p>
              {!isManagedByLibrary && (
                <button onClick={handleAdd} className="mt-3 text-brand-600 text-xs font-bold uppercase hover:text-brand-700 transition-colors">+ Add New Material</button>
              )}
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between text-[10px] uppercase font-bold text-slate-400">
            <span>Page {page} of {totalPages}</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(prev => Math.max(1, prev - 1))}
                className="px-3 py-1 border border-slate-200 rounded text-slate-600 hover:bg-slate-50"
                disabled={page === 1}
              >
                Prev
              </button>
              <button
                onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
                className="px-3 py-1 border border-slate-200 rounded text-slate-600 hover:bg-slate-50"
                disabled={page === totalPages}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const CategoryPill = ({ value }: { value: string }) => (
  <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase text-slate-700">
    {value || 'Uncategorized'}
  </span>
);

const FieldLabel = ({ text }: { text: string }) => (
  <div className="text-[9px] font-black uppercase text-slate-400 mb-1 tracking-wide leading-3">{text}</div>
);

const InlineInput = ({
  value,
  onChange,
  placeholder
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) => (
  <input
    value={value}
    onChange={(event) => onChange(event.target.value)}
    placeholder={placeholder}
    className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs text-slate-900 outline-none focus:border-brand-600"
  />
);

const InlineTextarea = ({
  value,
  onChange,
  placeholder,
  onAutoGrow
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onAutoGrow: (event: React.FormEvent<HTMLTextAreaElement>) => void;
}) => (
  <textarea
    value={value}
    onChange={(event) => onChange(event.target.value)}
    onInput={onAutoGrow}
    placeholder={placeholder}
    rows={1}
    className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs text-slate-900 outline-none focus:border-brand-600 resize-none overflow-hidden leading-4"
  />
);

const ConsumableCard = ({
  item,
  isEditing,
  onEdit,
  onDelete,
  onSave,
  onCancel,
  onUpdate,
  isManagedByLibrary,
  onAutoGrow
}: {
  item: ConsumableItem;
  isEditing: boolean;
  onEdit: (item: ConsumableItem) => void;
  onDelete: (id: string) => void;
  onSave: () => void;
  onCancel: () => void;
  onUpdate: (updates: Partial<ConsumableItem>) => void;
  isManagedByLibrary: boolean;
  onAutoGrow: (event: React.FormEvent<HTMLTextAreaElement>) => void;
}) => {
  const isLocked = isManagedByLibrary;

  const clickToEdit = () => {
    if (!isLocked && !isEditing) onEdit(item);
  };

  const value = (text: string) => (
    <div className="text-xs text-slate-700 break-words leading-4">{text || '-'}</div>
  );

  const showSpecs = !!item.specifications?.trim();
  const showBrand = !!item.brandExamples?.trim();
  const showSds = !!item.sdsPiRef?.trim();
  const showSug = !!item.customerSuggestions?.trim();

  return (
    <div className="border border-slate-200 rounded-lg bg-white px-3 py-2">
      <div className="flex items-start justify-between gap-3">
        <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr_1fr_auto] gap-3 w-full">
          <div className="space-y-1" onClick={clickToEdit}>
            <FieldLabel text="Category" />
            {isEditing ? (
              <InlineInput
                value={item.category}
                onChange={(value) => onUpdate({ category: value })}
                placeholder="Category"
              />
            ) : (
              <CategoryPill value={item.category} />
            )}
          </div>

          <div className="space-y-1" onClick={clickToEdit}>
            <FieldLabel text="First Filling / Usage Quantity" />
            {isEditing ? (
              <InlineInput
                value={item.firstFillingQty}
                onChange={(value) => onUpdate({ firstFillingQty: value })}
                placeholder="e.g. 150 Liters"
              />
            ) : (
              value(item.firstFillingQty)
            )}
          </div>

          <div className="space-y-1" onClick={clickToEdit}>
            <FieldLabel text="Consumption Amount During Operation" />
            {isEditing ? (
              <InlineInput
                value={item.consumptionDuringOperation}
                onChange={(value) => onUpdate({ consumptionDuringOperation: value })}
                placeholder="e.g. 2L per month"
              />
            ) : (
              value(item.consumptionDuringOperation)
            )}
          </div>

          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <FieldLabel text="Repkon Confirmation" />
              {isEditing ? (
                <select
                  value={item.repkonConfirmation}
                  onChange={(event) =>
                    onUpdate({ repkonConfirmation: event.target.value as RepkonConfirmationStatus })
                  }
                  className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-[10px] text-slate-700 outline-none focus:border-brand-600 w-full"
                >
                  {REPKON_STATUSES.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              ) : (
                <StatusBadge status={item.repkonConfirmation} />
              )}
            </div>

            <div className="flex items-center gap-1 text-slate-400 min-w-[56px] justify-end">
              {!isLocked && (
                isEditing ? (
                  <>
                    <button onClick={onSave} className="p-1 hover:text-emerald-600" aria-label="Save">
                      <Check size={14} />
                    </button>
                    <button onClick={onCancel} className="p-1 hover:text-slate-600" aria-label="Cancel">
                      <X size={14} />
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={() => onEdit(item)} className="p-1 hover:text-brand-600" aria-label="Edit">
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => onDelete(item.id)} className="p-1 hover:text-rose-600" aria-label="Delete">
                      <Trash2 size={14} />
                    </button>
                  </>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {(showSpecs || showBrand || showSds || showSug || isEditing) && (
        <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-3" onClick={clickToEdit}>
          {(showSpecs || isEditing) && (
            <div className="space-y-1">
              <FieldLabel text="Consumable Specifications" />
              {isEditing ? (
                <InlineTextarea
                  value={item.specifications}
                  onChange={(value) => onUpdate({ specifications: value })}
                  placeholder="Viscosity, standard, etc."
                  onAutoGrow={onAutoGrow}
                />
              ) : (
                value(item.specifications)
              )}
            </div>
          )}

          {(showBrand || isEditing) && (
            <div className="space-y-1">
              <FieldLabel text="Brand Examples" />
              {isEditing ? (
                <InlineTextarea
                  value={item.brandExamples}
                  onChange={(value) => onUpdate({ brandExamples: value })}
                  placeholder="Mobil, Shell, Castrol..."
                  onAutoGrow={onAutoGrow}
                />
              ) : (
                value(item.brandExamples)
              )}
            </div>
          )}

          {(showSds || isEditing) && (
            <div className="space-y-1">
              <FieldLabel text="SDS/PI Ref #" />
              {isEditing ? (
                <InlineInput
                  value={item.sdsPiRef}
                  onChange={(value) => onUpdate({ sdsPiRef: value })}
                  placeholder="Doc Reference"
                />
              ) : (
                value(item.sdsPiRef)
              )}
            </div>
          )}

          {(showSug || isEditing) && (
            <div className="space-y-1">
              <FieldLabel text="Customer Suggestions" />
              {isEditing ? (
                <InlineTextarea
                  value={item.customerSuggestions}
                  onChange={(value) => onUpdate({ customerSuggestions: value })}
                  placeholder="Alternative products..."
                  onAutoGrow={onAutoGrow}
                />
              ) : (
                value(item.customerSuggestions)
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
