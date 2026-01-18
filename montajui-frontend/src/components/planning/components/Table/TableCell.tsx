import React, { useRef } from 'react';
import { Calendar } from 'lucide-react';
import { SelectedCell } from '../../types';

interface TableCellProps {
    taskId: number | string;
    colId: string;
    content: React.ReactNode;
    val: string;
    extraClass?: string;
    isSelected: boolean;
    isEditing: boolean;
    editValue: string;
    onSelect: () => void;
    onStartEditing: (append: boolean) => void;
    onEditChange: (value: string) => void;
    onCommit: () => void;
    onCancel: () => void;
    onKeyDown: (e: React.KeyboardEvent) => void;
    onShowDatePicker: (rect: DOMRect) => void;
    isDateField: boolean;
    width?: number;
}

const TableCell: React.FC<TableCellProps> = ({
    taskId,
    colId,
    content,
    val,
    extraClass = "",
    isSelected,
    isEditing,
    editValue,
    onSelect,
    onStartEditing,
    onEditChange,
    onCommit,
    onCancel,
    onKeyDown,
    onShowDatePicker,
    isDateField,
    width
}) => {
    const inputRef = useRef<HTMLInputElement>(null);

    return (
        <td
            tabIndex={0}
            className={`planning-task-row border-r border-b border-slate-100 dark:border-slate-800 relative cursor-default outline-none ${extraClass} ${isSelected ? 'ring-[2.5px] ring-blue-500 ring-inset z-20 bg-blue-50/40 dark:bg-blue-900/40' : ''}`}
            style={{ width: width || 150, minWidth: width || 150 }}
            onClick={() => {
                if (isSelected && !isEditing) {
                    onStartEditing(true);
                } else {
                    onSelect();
                }
            }}
            onKeyDown={onKeyDown}
        >
            <div className="planning-cell-inner">
                <div className="flex items-center justify-between w-full h-full">
                    {isEditing ? (
                        <input
                            ref={inputRef}
                            autoFocus
                            className="w-full bg-transparent outline-none border-none p-0 text-inherit font-inherit"
                            value={editValue}
                            onChange={(e) => onEditChange(e.target.value)}
                            onBlur={onCommit}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') onCommit();
                                if (e.key === 'Escape') onCancel();
                            }}
                        />
                    ) : (
                        <>
                            <div className="flex-1 overflow-hidden truncate">
                                {content}
                            </div>
                            {isDateField && isSelected && (
                                <button
                                    className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        const rect = (e.currentTarget.parentElement?.parentElement?.parentElement as HTMLElement).getBoundingClientRect();
                                        onShowDatePicker(rect);
                                    }}
                                >
                                    <Calendar size={14} className="text-slate-400" />
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>
            {isSelected && !isEditing && (
                <div className="absolute -right-[3px] -bottom-[3px] w-1.5 h-1.5 bg-blue-500 border border-white dark:border-slate-900 z-30 pointer-events-none" />
            )}
        </td>
    );
};

export default TableCell;
