import React from 'react';
import { Plus, Minus } from 'lucide-react';
import { Task, ColumnVisibility, SelectedCell } from '../../types';
import TableCell from './TableCell';

interface TableRowProps {
    task?: Task;
    rowId: number | string;
    index: number;
    visibleCols: ColumnVisibility[];
    selectedCell: SelectedCell | null;
    onSelectCell: (field: string) => void;
    onRowContextMenu: (e: React.MouseEvent) => void;
    collapsedIds?: Set<number>;
    toggleTaskExpand?: (taskId: number) => void;
    isDateField: (colId: string) => boolean;
    startEditing: (field: string, initialValue: string, append: boolean) => void;
    editingCell: { taskId: number | string; field: string } | null;
    editValue: string;
    onEditChange: (value: string) => void;
    commitEdit: () => void;
    cancelEdit: () => void;
    handleKeyDownOnCell: (e: React.KeyboardEvent, field: string, currentValue: string) => void;
    onShowDatePicker: (rect: DOMRect) => void;
    emptyRowValues?: Record<string, any>;
    depth?: number;
}

const TableRow: React.FC<TableRowProps> = ({
    task,
    rowId,
    index,
    visibleCols,
    selectedCell,
    onSelectCell,
    onRowContextMenu,
    collapsedIds,
    toggleTaskExpand,
    isDateField,
    startEditing,
    editingCell,
    editValue,
    onEditChange,
    commitEdit,
    cancelEdit,
    handleKeyDownOnCell,
    onShowDatePicker,
    emptyRowValues,
    depth = 0
}) => {
    const isRowSelected = selectedCell?.taskId === rowId;

    return (
        <tr
            className={`planning-task-row group transition-colors border-b border-slate-100 dark:border-slate-800 leading-none ${isRowSelected
                ? 'bg-blue-50/30 dark:bg-blue-900/20'
                : task?.type === 'parent'
                    ? 'bg-slate-50/50 dark:bg-slate-800/30'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
        >
            <td
                className={`planning-task-row border-r border-b border-slate-100 dark:border-slate-800 transition-colors text-[11px] cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 w-10 min-w-[40px]
                    ${selectedCell?.taskId === rowId
                        ? 'bg-slate-200 dark:bg-slate-800 text-orange-400 font-bold'
                        : 'text-blue-400/70 dark:text-blue-500/50 bg-slate-50/20 dark:bg-slate-900/20'}`}
                onClick={() => onSelectCell('row')}
                onContextMenu={onRowContextMenu}
            >
                <div className="planning-cell-inner justify-center">
                    {index}
                </div>
            </td>
            {visibleCols.map((col) => {
                const val = task ? (task as any)[col.id] || '' : emptyRowValues?.[rowId]?.[col.id] || '';
                let extraClass = '';
                let content: React.ReactNode;

                if (col.id === 'name' && task) {
                    extraClass = `border-l-4 ${task.color === 'blue' ? 'border-l-blue-500' : task.color === 'green' ? 'border-l-green-500' : 'border-l-orange-500'} ${task.type === 'parent' ? 'font-bold' : ''}`;
                    content = (
                        <span className="flex items-center gap-1 w-full overflow-hidden" style={{ paddingLeft: `${depth * 16}px` }}>
                            {task.type === 'parent' && (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        toggleTaskExpand?.(task.id);
                                    }}
                                    className="hover:bg-slate-200 dark:hover:bg-slate-700 rounded p-0.5 transition-colors shrink-0"
                                >
                                    {collapsedIds?.has(task.id) ? <Plus size={12} /> : <Minus size={12} />}
                                </button>
                            )}
                            <span className="truncate">{val || '-'}</span>
                        </span>
                    );
                } else {
                    if (task?.type === 'parent') extraClass = 'font-bold';
                    else if (col.id === 'assigned' && task?.type === 'child') extraClass = 'text-slate-500 italic';
                    else if (col.id === 'priority') extraClass = 'text-slate-400';
                    content = <span className="truncate">{val || (task ? '-' : '')}</span>;
                }

                return (
                    <TableCell
                        key={col.id}
                        taskId={rowId}
                        colId={col.id}
                        val={val}
                        content={content}
                        extraClass={extraClass}
                        isSelected={selectedCell?.taskId === rowId && selectedCell?.field === col.id}
                        isEditing={editingCell?.taskId === rowId && editingCell?.field === col.id}
                        editValue={editValue}
                        onSelect={() => onSelectCell(col.id)}
                        onStartEditing={(append) => startEditing(col.id, val, append)}
                        onEditChange={onEditChange}
                        onCommit={commitEdit}
                        onCancel={cancelEdit}
                        onKeyDown={(e) => handleKeyDownOnCell(e, col.id, val)}
                        onShowDatePicker={onShowDatePicker}
                        isDateField={isDateField(col.id)}
                        width={col.width}
                    />
                );
            })}
        </tr>
    );
};

export default TableRow;
