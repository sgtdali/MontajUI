import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { ColumnVisibility } from '../../types';

interface TableHeaderProps {
    visibleColumns: ColumnVisibility[];
    onManageColumns: () => void;
    onReorderColumns: (newColumns: ColumnVisibility[]) => void;
}

const TableHeader: React.FC<TableHeaderProps> = ({
    visibleColumns,
    onManageColumns,
    onReorderColumns
}) => {
    const [draggedColId, setDraggedColId] = useState<string | null>(null);
    const [dropTargetId, setDropTargetId] = useState<string | null>(null);
    const [openMenu, setOpenMenu] = useState<{ field: string; top: number; left: number } | null>(null);

    const handleDragStart = (e: React.DragEvent, id: string) => {
        setDraggedColId(id);
        e.dataTransfer.setData('columnId', id);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e: React.DragEvent, id: string) => {
        e.preventDefault();
        if (id !== draggedColId) setDropTargetId(id);
    };

    const handleDrop = (e: React.DragEvent, targetId: string) => {
        e.preventDefault();
        const draggedId = e.dataTransfer.getData('columnId');
        if (draggedId && draggedId !== targetId) {
            const newColumns = [...visibleColumns];
            const draggedIdx = newColumns.findIndex(c => c.id === draggedId);
            const targetIdx = newColumns.findIndex(c => c.id === targetId);
            if (draggedIdx !== -1 && targetIdx !== -1) {
                const [draggedItem] = newColumns.splice(draggedIdx, 1);
                newColumns.splice(targetIdx, 0, draggedItem);
                onReorderColumns(newColumns);
            }
        }
        setDraggedColId(null);
        setDropTargetId(null);
    };

    const visibleCols = visibleColumns.filter(c => c.visible);

    return (
        <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold z-10 shadow-sm">
            <tr>
                <th className="border-b border-r border-slate-200 dark:border-slate-700 p-2 w-10 text-center cursor-pointer active:cursor-grabbing hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors select-none">#</th>
                {visibleCols.map(col => {
                    const isDragging = draggedColId === col.id;
                    const isTarget = dropTargetId === col.id;
                    const widthClass = col.id === 'name' ? 'w-64' : 'w-32';

                    return (
                        <th
                            key={col.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, col.id)}
                            onDragOver={(e) => handleDragOver(e, col.id)}
                            onDrop={(e) => handleDrop(e, col.id)}
                            onDragEnd={() => { setDraggedColId(null); setDropTargetId(null); }}
                            className={`border-b border-r border-slate-200 dark:border-slate-700 p-2 text-left group relative ${widthClass} min-w-[100px] cursor-pointer active:cursor-grabbing hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-all select-none
                                ${isDragging ? 'opacity-40 bg-blue-50 dark:bg-blue-900/20' : ''}
                                ${isTarget ? 'border-l-2 border-l-blue-500 bg-blue-50/50 dark:bg-blue-900/10' : ''}`}
                        >
                            <div className="flex items-center justify-between pointer-events-none">
                                <span className="truncate uppercase">{col.label}</span>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                                        setOpenMenu({ field: col.id, top: rect.bottom + window.scrollY, left: rect.left + window.scrollX - 120 });
                                    }}
                                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-all pointer-events-auto"
                                >
                                    <ChevronDown size={14} className="text-slate-400" />
                                </button>
                            </div>
                        </th>
                    );
                })}
            </tr>

            {openMenu && (
                <>
                    <div className="fixed inset-0 z-[190]" onClick={() => setOpenMenu(null)} />
                    <div
                        style={{ top: openMenu.top, left: openMenu.left }}
                        className="fixed z-[200] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded shadow-xl py-1 min-w-[150px] animate-in fade-in zoom-in duration-100 normal-case font-normal"
                    >
                        <button className="w-full text-left px-4 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200">Sort Ascending</button>
                        <button className="w-full text-left px-4 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200">Sort Descending</button>
                        <div className="h-px bg-slate-200 dark:bg-slate-700 my-1" />
                        <button
                            onClick={() => { onManageColumns(); setOpenMenu(null); }}
                            className="w-full text-left px-4 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                        >
                            Manage Columns...
                        </button>
                    </div>
                </>
            )}
        </thead>
    );
};

export default TableHeader;
