import React from 'react';
import {
    PlusCircle, Scissors, Copy, Clipboard,
    PaintBucket, User, Indent, Outdent,
    Link as LinkIcon, Diamond, ArrowUpToLine,
    ArrowDownToLine, Info, Lock, Trash2
} from 'lucide-react';

interface RowContextMenuProps {
    top: number;
    left: number;
    onClose: () => void;
    onAddTask: () => void;
    onDelete: () => void;
}

const RowContextMenu: React.FC<RowContextMenuProps> = ({ top, left, onClose, onAddTask, onDelete }) => {
    const contextMenuItem = (icon: React.ReactNode, label: string, onClick?: () => void, danger?: boolean) => (
        <button
            onClick={() => { onClick?.(); onClose(); }}
            className={`w-full flex items-center gap-3 px-3 py-1.5 text-xs hover:bg-blue-600 hover:text-white transition-colors text-slate-300 ${danger ? 'hover:bg-red-600' : ''}`}
        >
            <span className="shrink-0 text-slate-400 group-hover:text-white">{icon}</span>
            <span className="flex-1 text-left">{label}</span>
        </button>
    );

    const separator = <div className="h-px bg-slate-700/50 my-1 mx-2" />;

    return (
        <>
            <div className="fixed inset-0 z-[190]" onClick={onClose} />
            <div
                style={{ top, left }}
                className="fixed z-[200] bg-[#252a3a] border border-slate-700/50 rounded shadow-2xl py-2 min-w-[200px] animate-in fade-in zoom-in duration-100 ring-1 ring-black/20"
            >
                {contextMenuItem(<PlusCircle size={14} />, "Add Task", onAddTask)}
                {separator}
                {contextMenuItem(<Scissors size={14} />, "Cut")}
                {contextMenuItem(<Copy size={14} />, "Copy")}
                {contextMenuItem(<Clipboard size={14} />, "Paste")}
                {contextMenuItem(<PaintBucket size={14} />, "Color")}
                {separator}
                {contextMenuItem(<User size={14} />, "Assign")}
                {contextMenuItem(<Indent size={14} />, "Indent")}
                {contextMenuItem(<Outdent size={14} />, "Outdent")}
                {contextMenuItem(<LinkIcon size={14} />, "Link Tasks")}
                {contextMenuItem(<Diamond size={14} />, "Milestone")}
                {separator}
                {contextMenuItem(<ArrowUpToLine size={14} />, "Insert row above")}
                {contextMenuItem(<ArrowDownToLine size={14} />, "Insert row below")}
                {separator}
                {contextMenuItem(<Info size={14} />, "Show Task Info")}
                {contextMenuItem(<Lock size={14} />, "Lock Task")}
                {contextMenuItem(<Trash2 size={14} />, "Delete", onDelete, true)}
            </div>
        </>
    );
};

export default RowContextMenu;
