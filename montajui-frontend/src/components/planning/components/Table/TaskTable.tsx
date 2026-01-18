import React, { useState, useEffect } from 'react';
import { Task, SelectedCell, ColumnVisibility } from '../../types';
import { formatTurkishDate } from '../../utils/dateUtils';
import TableHeader from './TableHeader';
import TableRow from './TableRow';
import RowContextMenu from './RowContextMenu';

interface TaskTableProps {
    containerRef: React.RefObject<HTMLDivElement>;
    onScroll: (e: React.UIEvent<HTMLDivElement>) => void;
    tasks: Task[];
    emptyRowValues: Record<string, any>;
    selectedCell: SelectedCell | null;
    setSelectedCell: (cell: SelectedCell | null) => void;
    setDatePickerPos: (pos: { top: number; left: number }) => void;
    setShowDatePicker: (show: boolean) => void;
    visibleColumns: ColumnVisibility[];
    tableWidth: number;
    onManageColumns: () => void;
    onReorderColumns: (newColumns: ColumnVisibility[]) => void;
    onTaskUpdate: (taskId: number | string, field: string, value: string) => void;
    onAddTask: (taskId: number | string) => void;
    onDeleteTask: (taskId: number | string) => void;
    collapsedIds: Set<number>;
    toggleTaskExpand: (taskId: number) => void;
    onColumnResize: (id: string, newWidth: number) => void;
    totalTaskCount: number;
}

const TaskTable: React.FC<TaskTableProps> = ({
    containerRef,
    onScroll,
    tasks,
    emptyRowValues,
    selectedCell,
    setSelectedCell,
    setDatePickerPos,
    setShowDatePicker,
    visibleColumns,
    tableWidth,
    onManageColumns,
    onReorderColumns,
    onTaskUpdate,
    onAddTask,
    onDeleteTask,
    collapsedIds,
    toggleTaskExpand,
    onColumnResize,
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

    const isValidDate = (s: string) => {
        const regex = /^\d{2}\.\d{2}\.\d{4}$/;
        if (!regex.test(s)) return false;
        const [d, m, y] = s.split('.').map(Number);
        const date = new Date(y, m - 1, d);
        return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
    };

    const startEditing = (taskId: number | string, field: string, initialValue: string, append: boolean = false) => {
        setEditingCell({ taskId, field });
        setEditValue(append ? initialValue : '');
        setOriginalValue(initialValue);
    };

    const commitEdit = () => {
        if (editingCell) {
            let finalValue = editValue;
            if (isDateField(editingCell.field)) {
                if (!isValidDate(editValue)) {
                    finalValue = originalValue || formatTurkishDate(new Date());
                }
            }
            onTaskUpdate(editingCell.taskId, editingCell.field, finalValue);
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

        const menuHeight = 480; // Estimated height of the context menu
        const menuWidth = 200;
        let top = e.clientY;
        let left = e.clientX;

        // If clicking near the bottom, open upwards
        if (top + menuHeight > window.innerHeight) {
            top = top - menuHeight;
        }

        // If clicking near the right edge, shift left
        if (left + menuWidth > window.innerWidth) {
            left = left - menuWidth;
        }

        setRowContextMenu({ taskId, top, left });
    };

    const getTaskDepth = (task: Task, allTasks: Task[]) => {
        let depth = 0;
        let current = task;
        while (current.parentId) {
            const parent = allTasks.find(t => t.id === current.parentId);
            if (parent) {
                depth++;
                current = parent;
            } else {
                break;
            }
        }
        return depth;
    };

    const visibleCols = visibleColumns.filter(c => c.visible);

    return (
        <div
            ref={containerRef}
            onScroll={onScroll}
            className="h-full bg-white dark:bg-slate-900 overflow-x-auto overflow-y-auto custom-scrollbar hide-vertical-scrollbar"
        >
            <table className="planning-table text-xs" style={{ width: tableWidth }}>
                <TableHeader
                    visibleColumns={visibleColumns}
                    onManageColumns={onManageColumns}
                    onReorderColumns={onReorderColumns}
                    onColumnResize={onColumnResize}
                />
                <tbody className="">
                    {tasks.map((task, idx) => {
                        const depth = getTaskDepth(task, tasks);
                        return (
                            <TableRow
                                key={task.id}
                                task={task}
                                rowId={task.id}
                                index={idx + 1}
                                depth={depth}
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
                                    const pickerHeight = 350;
                                    let top = rect.bottom + window.scrollY;
                                    if (rect.bottom + pickerHeight > window.innerHeight) {
                                        top = rect.top + window.scrollY - pickerHeight;
                                    }
                                    setDatePickerPos({ top, left: rect.left + window.scrollX });
                                    setShowDatePicker(true);
                                }}
                            />
                        );
                    })}
                    {/* Empty rows */}
                    {Array.from({ length: Math.max(0, 50 - tasks.length) }).map((_, i) => {
                        const rowId = `empty-${i}`;
                        return (
                            <TableRow
                                key={rowId}
                                rowId={rowId}
                                index={tasks.length + i + 1}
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
                                    const pickerHeight = 350;
                                    let top = rect.bottom + window.scrollY;
                                    if (rect.bottom + pickerHeight > window.innerHeight) {
                                        top = rect.top + window.scrollY - pickerHeight;
                                    }
                                    setDatePickerPos({ top, left: rect.left + window.scrollX });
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
