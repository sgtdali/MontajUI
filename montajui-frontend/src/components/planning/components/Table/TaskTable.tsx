import React, { useState, useEffect } from 'react';
import { Task, SelectedCell, ColumnVisibility } from '../../types';
import TableHeader from './TableHeader';
import TableRow from './TableRow';
import RowContextMenu from './RowContextMenu';

interface TaskTableProps {
    tasks: Task[];
    emptyRowValues: Record<string, any>;
    selectedCell: SelectedCell | null;
    setSelectedCell: (cell: SelectedCell | null) => void;
    setDatePickerPos: (pos: { top: number; left: number }) => void;
    setShowDatePicker: (show: boolean) => void;
    visibleColumns: ColumnVisibility[];
    onManageColumns: () => void;
    onReorderColumns: (newColumns: ColumnVisibility[]) => void;
    onTaskUpdate: (taskId: number | string, field: string, value: string) => void;
    onAddTask: (taskId: number | string) => void;
    onDeleteTask: (taskId: number | string) => void;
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
    onReorderColumns,
    onTaskUpdate,
    onAddTask,
    onDeleteTask,
    collapsedIds,
    toggleTaskExpand,
    totalTaskCount
}) => {
    const [rowContextMenu, setRowContextMenu] = useState<{ taskId: number | string; top: number; left: number } | null>(null);

    // States for refined editing behavior
    const [editingCell, setEditingCell] = useState<{ taskId: number | string; field: string } | null>(null);
    const [editValue, setEditValue] = useState('');
    const [originalValue, setOriginalValue] = useState('');

    useEffect(() => {
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Delete' && selectedCell?.field === 'row' && !editingCell) {
                onDeleteTask(selectedCell.taskId);
            }
        };

        window.addEventListener('keydown', handleGlobalKeyDown);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown);
    }, [selectedCell, editingCell, onDeleteTask]);

    const isDateField = (colId: string) => {
        const dateFields = ['start', 'finish', 'actualStart', 'actualFinish', 'baselineStart', 'baselineFinish', 'plannedStart', 'plannedFinish'];
        return dateFields.includes(colId) || colId.toLowerCase().includes('date');
    };

    const startEditing = (taskId: number | string, field: string, initialValue: string, append: boolean = false) => {
        if (isDateField(field)) return;
        setEditingCell({ taskId, field });
        setEditValue(append ? initialValue : '');
        setOriginalValue(initialValue);
    };

    const commitEdit = () => {
        if (editingCell) {
            onTaskUpdate(editingCell.taskId, editingCell.field, editValue);
            setEditingCell(null);
        }
    };

    const cancelEdit = () => {
        setEditingCell(null);
    };

    const handleKeyDownOnCell = (e: React.KeyboardEvent, taskId: number | string, field: string, currentValue: string) => {
        if (editingCell) return;
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            setEditingCell({ taskId, field });
            setEditValue(e.key);
            setOriginalValue(currentValue);
            return;
        }
        if (e.key === 'Enter') {
            e.preventDefault();
            startEditing(taskId, field, currentValue, true);
        }
    };

    const handleRowContextMenu = (e: React.MouseEvent, taskId: number | string) => {
        e.preventDefault();
        setSelectedCell({ taskId, field: 'row' });
        setRowContextMenu({ taskId, top: e.clientY, left: e.clientX });
    };

    const visibleCols = visibleColumns.filter(c => c.visible);

    return (
        <div className="h-full bg-white dark:bg-slate-900 overflow-x-auto overflow-y-auto custom-scrollbar">
            <table className="min-w-full w-full text-xs border-collapse table-fixed">
                <TableHeader
                    visibleColumns={visibleColumns}
                    onManageColumns={onManageColumns}
                    onReorderColumns={onReorderColumns}
                />
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {tasks.map((task) => (
                        <TableRow
                            key={task.id}
                            task={task}
                            rowId={task.id}
                            index={(task as any).originalIndex}
                            visibleCols={visibleCols}
                            selectedCell={selectedCell}
                            onSelectCell={(field) => setSelectedCell({ taskId: task.id, field })}
                            onRowContextMenu={(e) => handleRowContextMenu(e, task.id)}
                            collapsedIds={collapsedIds}
                            toggleTaskExpand={toggleTaskExpand}
                            isDateField={isDateField}
                            startEditing={(field, init, append) => startEditing(task.id, field, init, append)}
                            editingCell={editingCell}
                            editValue={editValue}
                            onEditChange={setEditValue}
                            commitEdit={commitEdit}
                            cancelEdit={cancelEdit}
                            handleKeyDownOnCell={(e, field, current) => handleKeyDownOnCell(e, task.id, field, current)}
                            onShowDatePicker={(rect) => {
                                setDatePickerPos({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX });
                                setShowDatePicker(true);
                            }}
                        />
                    ))}
                    {/* Empty rows */}
                    {Array.from({ length: Math.max(0, 50 - tasks.length) }).map((_, i) => {
                        const rowId = `empty-${i}`;
                        return (
                            <TableRow
                                key={rowId}
                                rowId={rowId}
                                index={totalTaskCount + i + 1}
                                visibleCols={visibleCols}
                                selectedCell={selectedCell}
                                onSelectCell={(field) => setSelectedCell({ taskId: rowId, field })}
                                onRowContextMenu={(e) => handleRowContextMenu(e, rowId)}
                                isDateField={isDateField}
                                startEditing={(field, init, append) => startEditing(rowId, field, init, append)}
                                editingCell={editingCell}
                                editValue={editValue}
                                onEditChange={setEditValue}
                                commitEdit={commitEdit}
                                cancelEdit={cancelEdit}
                                handleKeyDownOnCell={(e, field, current) => handleKeyDownOnCell(e, rowId, field, current)}
                                onShowDatePicker={(rect) => {
                                    setDatePickerPos({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX });
                                    setShowDatePicker(true);
                                }}
                                emptyRowValues={emptyRowValues}
                            />
                        );
                    })}
                </tbody>
            </table>

            {rowContextMenu && (
                <RowContextMenu
                    top={rowContextMenu.top}
                    left={rowContextMenu.left}
                    onClose={() => setRowContextMenu(null)}
                    onAddTask={() => onAddTask(rowContextMenu.taskId)}
                    onDelete={() => onDeleteTask(rowContextMenu.taskId)}
                />
            )}
        </div>
    );
};

export default TaskTable;
