import React, { useState } from 'react';
import { X, Plus, ChevronDown } from 'lucide-react';
import { ColumnVisibility } from '../../types';

interface ManageColumnsModalProps {
    show: boolean;
    onClose: () => void;
    columns: ColumnVisibility[];
    toggleColumn: (id: string) => void;
    onCreateColumn: (name: string, type: string) => void;
}

const ManageColumnsModal: React.FC<ManageColumnsModalProps> = ({
    show,
    onClose,
    columns,
    toggleColumn,
    onCreateColumn
}) => {
    const [newColName, setNewColName] = useState('');
    const [newColType, setNewColType] = useState('Text');
    const [isTypeMenuOpen, setIsTypeMenuOpen] = useState(false);

    if (!show) return null;

    const columnTypes = ['Text', 'Number', 'Date', 'Checkbox', 'Currency', 'Dropdown'];

    const handleCreate = () => {
        if (newColName.trim()) {
            onCreateColumn(newColName.trim(), newColType);
            setNewColName('');
        }
    };

    // Sort columns alphabetically for the list
    const sortedColumns = [...columns].sort((a, b) => a.label.localeCompare(b.label));

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-[#111827] w-[450px] rounded-xl shadow-2xl border border-slate-800 flex flex-col max-h-[90vh] text-slate-100">
                {/* Header */}
                <div className="p-8 flex items-center justify-between">
                    <h2 className="text-[20px] font-bold tracking-tight">Show, hide or create columns</h2>
                    <button onClick={onClose} className="text-slate-500 hover:text-slate-300 transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <div className="px-8 pb-8 overflow-y-auto custom-scrollbar flex-1">
                    {/* Create Custom Column Section */}
                    <div className="mb-10">
                        <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-[1px] mb-4">CREATE CUSTOM COLUMN</h3>
                        <div className="flex gap-2 h-11">
                            <input
                                type="text"
                                placeholder="Custom column name"
                                className="flex-1 bg-[#1f2937] border border-slate-700/50 rounded-lg px-4 text-sm text-slate-200 outline-none focus:border-slate-500 transition-colors"
                                value={newColName}
                                onChange={(e) => setNewColName(e.target.value)}
                            />
                            <div className="relative w-36">
                                <button
                                    className="w-full h-full bg-[#1f2937] border border-slate-700/50 rounded-lg px-4 text-sm text-slate-200 flex items-center justify-between hover:border-slate-500 transition-colors"
                                    onClick={() => setIsTypeMenuOpen(!isTypeMenuOpen)}
                                >
                                    {newColType}
                                    <ChevronDown size={16} className="text-slate-500" />
                                </button>
                                {isTypeMenuOpen && (
                                    <div className="absolute top-full left-0 w-full mt-2 bg-[#1f2937] border border-slate-700/50 rounded-lg shadow-2xl z-20 overflow-hidden ring-1 ring-black ring-opacity-5">
                                        {columnTypes.map(type => (
                                            <button
                                                key={type}
                                                className="w-full text-left px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
                                                onClick={() => {
                                                    setNewColType(type);
                                                    setIsTypeMenuOpen(false);
                                                }}
                                            >
                                                {type}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <button
                                onClick={handleCreate}
                                className="bg-[#1f2937] border border-slate-700/50 rounded-lg px-4 flex items-center justify-center hover:bg-slate-700 transition-colors"
                            >
                                <Plus size={20} className="text-slate-300" />
                            </button>
                        </div>
                    </div>

                    {/* Show/Hide Columns Section */}
                    <div>
                        <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-[1px] mb-4">SHOW/HIDE COLUMNS</h3>
                        <div className="grid grid-cols-1 gap-1">
                            {sortedColumns.map((col) => (
                                <label
                                    key={col.id}
                                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer group transition-colors"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        toggleColumn(col.id);
                                    }}
                                >
                                    <div className="relative flex items-center">
                                        <div className={`w-4.5 h-4.5 rounded-[4px] border transition-all flex items-center justify-center ${col.visible
                                            ? 'bg-[#9eca00] border-[#9eca00]'
                                            : 'border-slate-600 bg-transparent group-hover:border-slate-500'
                                            }`}>
                                            {col.visible && (
                                                <div className="w-1.5 h-3 border-r-2 border-b-2 border-slate-900 rotate-45 -mt-1" />
                                            )}
                                        </div>
                                    </div>
                                    <span className={`text-[14px] font-medium tracking-wide ${col.visible ? 'text-slate-200' : 'text-slate-500'} group-hover:text-white transition-colors`}>
                                        {col.label}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-8 border-t border-slate-800 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-12 py-3 bg-[#9eca00] hover:bg-[#8bb400] text-[#111827] font-bold rounded-lg shadow-sm transition-all transform active:scale-95"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ManageColumnsModal;
