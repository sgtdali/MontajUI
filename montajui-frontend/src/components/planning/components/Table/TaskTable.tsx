import React, { useState } from 'react';
import { Calendar, Minus, Plus, ChevronDown } from 'lucide-react';
import { Task, SelectedCell, ColumnVisibility } from '../../types';

interface TaskTableProps {
    tasks: Task[];
    emptyRowValues: Record<string, any>;
    selectedCell: SelectedCell | null;
    setSelectedCell: (cell: SelectedCell | null) => void;
    setDatePickerPos: (pos: { top: number; left: number }) => void;
    setShowDatePicker: (show: boolean) => void;
    visibleColumns: ColumnVisibility[];
    onManageColumns: () => void;
    collapsedIds: Set<number>;
    toggleTaskExpand: (taskId: number) => void;
    totalTaskCount: number;
}

const TaskTable: React.FC<TaskTableProps> = ({
    tasks,
    emptyRowValues,
    selectedCell,
    setSelectedCell,
    setDatePickerPos,
    setShowDatePicker,
    visibleColumns,
    onManageColumns,
    collapsedIds,
    toggleTaskExpand,
    totalTaskCount
}) => {
    const [openMenu, setOpenMenu] = useState<{ field: string; top: number; left: number } | null>(null);

    const isSelected = (taskId: number | string, field: string) =>
        selectedCell?.taskId === taskId && selectedCell?.field === field;

    const isDateField = (colId: string) => {
        const dateFields = ['start', 'finish', 'actualStart', 'actualFinish', 'baselineStart', 'baselineFinish', 'plannedStart', 'plannedFinish'];
        return dateFields.includes(colId) || colId.toLowerCase().includes('date');
    };

    const renderCell = (taskId: number | string, colId: string, content: React.ReactNode, extraClass = "") => {
        return (
            <td
                key={colId}
                className={`p-2 border-r border-slate-100 dark:border-slate-800 relative cursor-default ${extraClass} ${isSelected(taskId, colId) ? 'ring-2 ring-blue-500 z-20 bg-blue-50/30 dark:bg-blue-900/20' : ''}`}
                onClick={() => setSelectedCell({ taskId, field: colId })}
            >
                <div className="flex items-center justify-between w-full h-full">
                    <span className="truncate">{content}</span>
                    {isDateField(colId) && isSelected(taskId, colId) && (
                        <button
                            className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors"
                            onClick={(e) => {
                                e.stopPropagation();
                                const rect = (e.currentTarget.parentElement?.parentElement as HTMLElement).getBoundingClientRect();
                                setDatePickerPos({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX });
                                setShowDatePicker(true);
                            }}
                        >
                            <Calendar size={14} className="text-slate-400" />
                        </button>
                    )}
                </div>
                {isSelected(taskId, colId) && (
                    <div className="absolute -right-[3px] -bottom-[3px] w-1.5 h-1.5 bg-blue-500 border border-white dark:border-slate-900 z-30" />
                )}
            </td>
        );
    };

    const renderHeader = (label: string, field: string, widthClass = "") => {
        return (
            <th key={field} className={`border-b border-r border-slate-200 dark:border-slate-700 p-2 text-left group relative ${widthClass} min-w-[100px]`}>
                <div className="flex items-center justify-between">
                    <span className="truncate uppercase">{label}</span>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            const rect = e.currentTarget.getBoundingClientRect();
                            setOpenMenu({ field, top: rect.bottom + window.scrollY, left: rect.left + window.scrollX - 120 });
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-all"
                    >
                        <ChevronDown size={14} className="text-slate-400" />
                    </button>
                </div>
            </th>
        );
    };

    const visibleCols = visibleColumns.filter(c => c.visible);

    return (
        <div className="h-full bg-white dark:bg-slate-900 overflow-x-auto overflow-y-auto custom-scrollbar">
            <table className="min-w-full w-full text-xs border-collapse table-fixed">
                <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold z-10 shadow-sm">
                    <tr>
                        <th className="border-b border-r border-slate-200 dark:border-slate-700 p-2 w-10 text-center">#</th>
                        {visibleCols.map(col => renderHeader(col.label, col.id, col.id === 'name' ? 'w-64' : 'w-32'))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {tasks.map((task) => (
                        <tr key={task.id} className={`${task.type === 'parent' ? 'bg-slate-50/50 dark:bg-slate-800/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'} group h-8`}>
                            <td className="p-2 text-center text-slate-400 border-r border-slate-100 dark:border-slate-800 bg-slate-50/20 dark:bg-slate-900/20">{(task as any).originalIndex}</td>
                            {visibleCols.map((col) => {
                                const cellValue = (task as any)[col.id];
                                let content: React.ReactNode = cellValue !== undefined && cellValue !== null && cellValue !== '' ? cellValue : '-';
                                let extraClass = '';

                                if (col.id === 'name') {
                                    extraClass = `border-l-4 ${task.color === 'blue' ? 'border-l-blue-500' : task.color === 'green' ? 'border-l-green-500' : 'border-l-orange-500'} ${task.type === 'parent' ? 'font-bold' : 'pl-6'}`;
                                    content = (
                                        <span className="flex items-center gap-1">
                                            {task.type === 'parent' && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        toggleTaskExpand(task.id);
                                                    }}
                                                    className="hover:bg-slate-200 dark:hover:bg-slate-700 rounded p-0.5 transition-colors"
                                                >
                                                    {collapsedIds.has(task.id) ? <Plus size={12} /> : <Minus size={12} />}
                                                </button>
                                            )}
                                            {task.name}
                                        </span>
                                    );
                                } else if (task.type === 'parent') {
                                    extraClass = 'font-bold';
                                } else if (col.id === 'assigned' && task.type === 'child') {
                                    extraClass = 'text-slate-500 italic';
                                } else if (col.id === 'priority') {
                                    extraClass = 'text-slate-400';
                                }

                                return renderCell(task.id, col.id, content, extraClass);
                            })}
                        </tr>
                    ))}
                    {/* Empty rows */}
                    {Array.from({ length: Math.max(0, 50 - tasks.length) }).map((_, i) => {
                        const rowId = `empty-${i}`;
                        return (
                            <tr key={rowId} className="h-8">
                                <td className="p-2 text-center text-slate-300 dark:text-slate-700 border-r border-slate-100 dark:border-slate-800 bg-slate-50/10 dark:bg-slate-900/10">
                                    {totalTaskCount + i + 1}
                                </td>
                                {visibleCols.map((col) => (
                                    renderCell(rowId, col.id, emptyRowValues[rowId]?.[col.id] || "")
                                ))}
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            {/* Column Menu Popover */}
            {openMenu && (
                <>
                    <div
                        className="fixed inset-0 z-[190]"
                        onClick={() => setOpenMenu(null)}
                    />
                    <div
                        style={{ top: openMenu.top, left: openMenu.left }}
                        className="fixed z-[200] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded shadow-xl py-1 min-w-[150px] animate-in fade-in zoom-in duration-100"
                    >
                        <button className="w-full text-left px-4 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200">Sort Ascending</button>
                        <button className="w-full text-left px-4 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200">Sort Descending</button>
                        <div className="h-px bg-slate-200 dark:bg-slate-700 my-1" />
                        <button
                            onClick={() => {
                                onManageColumns();
                                setOpenMenu(null);
                            }}
                            className="w-full text-left px-4 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                        >
                            Manage Columns...
                        </button>
                    </div>
                </>
            )}
        </div>
    );
};

export default TaskTable;
