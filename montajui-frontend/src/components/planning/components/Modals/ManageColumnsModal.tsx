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
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-[#1e222d] w-[450px] rounded-lg shadow-2xl border border-slate-700/50 flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="p-6 flex items-center justify-between">
                    <h2 className="text-xl font-semibold text-slate-100 italic font-medium">Show, hide or create columns</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="px-6 pb-6 overflow-y-auto custom-scrollbar flex-1">
                    {/* Create Custom Column Section */}
                    <div className="mb-8">
                        <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-3">CREATE CUSTOM COLUMN</h3>
                        <div className="flex gap-2 h-10">
                            <input
                                type="text"
                                placeholder="Custom column name"
                                className="flex-1 bg-[#161922] border border-slate-700 rounded px-3 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                                value={newColName}
                                onChange={(e) => setNewColName(e.target.value)}
                            />
                            <div className="relative w-32">
                                <button
                                    className="w-full h-full bg-[#161922] border border-slate-700 rounded px-3 text-sm text-slate-200 flex items-center justify-between"
                                    onClick={() => setIsTypeMenuOpen(!isTypeMenuOpen)}
                                >
                                    {newColType}
                                    <ChevronDown size={14} className="text-slate-500" />
                                </button>
                                {isTypeMenuOpen && (
                                    <div className="absolute top-full left-0 w-full mt-1 bg-[#2a2f3e] border border-slate-700 rounded shadow-xl z-20 overflow-hidden">
                                        {columnTypes.map(type => (
                                            <button
                                                key={type}
                                                className="w-full text-left px-3 py-2 text-sm text-slate-200 hover:bg-blue-600 transition-colors"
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
                                className="bg-[#2a2f3e] border border-slate-700 rounded px-4 text-sm text-slate-200 hover:bg-slate-700 transition-colors"
                            >
                                <Plus size={16} className="text-slate-200" />
                            </button>
                        </div>
                    </div>

                    {/* Show/Hide Columns Section */}
                    <div>
                        <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-3">SHOW/HIDE COLUMNS</h3>
                        <div className="space-y-3">
                            {sortedColumns.map((col) => (
                                <label
                                    key={col.id}
                                    className="flex items-center gap-3 group cursor-pointer"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        toggleColumn(col.id);
                                    }}
                                >
                                    <div className="relative flex items-center">
                                        <div className={`w-4 h-4 rounded-sm border transition-all flex items-center justify-center ${col.visible
                                                ? 'bg-[#c6f023] border-[#c6f023]'
                                                : 'border-slate-600 bg-transparent group-hover:border-slate-500'
                                            }`}>
                                            {col.visible && (
                                                <div className="w-2 h-2 bg-slate-900 rounded-[1px]" />
                                            )}
                                        </div>
                                    </div>
                                    <span className={`text-sm tracking-wide ${col.visible ? 'text-slate-200' : 'text-slate-400'} group-hover:text-white transition-colors`}>
                                        {col.label}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-slate-700/50">
                    <button
                        onClick={onClose}
                        className="bg-[#3b4252] hover:bg-[#434c5e] text-slate-200 px-8 py-2.5 rounded text-sm transition-colors font-medium"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ManageColumnsModal;
