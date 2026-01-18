import React from 'react';
import {
    PlusCircle, UserPlus, RefreshCcw, Undo2, Redo2,
    Outdent, Indent, Link2, Link2Off, Trash2,
    Type, PaintBucket, Hash, Diamond, Scissors,
    Copy, Clipboard, Link, FileText, MessageSquare,
    Columns, Table, Search, Download, Upload,
    Printer, Info, Send, Filter, Lock, Settings
} from 'lucide-react';

interface ToolbarButtonProps {
    icon: React.ReactNode;
    label: string;
    onClick?: () => void;
}

const ToolbarButton: React.FC<ToolbarButtonProps> = ({ icon, label, onClick }) => {
    return (
        <div className="relative group flex justify-center">
            <button
                onClick={onClick}
                className="p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors"
            >
                {React.cloneElement(icon as React.ReactElement, { size: 18 })}
            </button>

            {/* Tooltip */}
            <div className="absolute top-full mt-2 flex flex-col items-center z-[999] pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                {/* Arrow */}
                <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[6px] border-b-white dark:border-b-slate-800" />
                {/* Box */}
                <div className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-medium px-2 py-1 rounded shadow-lg whitespace-nowrap uppercase tracking-wider border border-slate-100 dark:border-slate-700">
                    {label}
                </div>
            </div>
        </div>
    );
};

interface PlanningToolbarProps {
    onIndent?: () => void;
    onOutdent?: () => void;
    onAddTask?: () => void;
    onDeleteTask?: () => void;
}

const PlanningToolbar: React.FC<PlanningToolbarProps> = ({
    onIndent,
    onOutdent,
    onAddTask,
    onDeleteTask
}) => {
    const separator = <div className="w-px h-4 bg-slate-200 dark:bg-slate-700/50 mx-1 shrink-0" />;

    return (
        <div className="h-10 flex items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 shrink-0 z-[100] relative">
            <div className="flex items-center gap-1 overflow-visible">
                <ToolbarButton icon={<PlusCircle />} label="Add Task" onClick={onAddTask} />
                <ToolbarButton icon={<UserPlus />} label="Add Resource" />
                <ToolbarButton icon={<RefreshCcw />} label="Refresh" />

                {separator}

                <ToolbarButton icon={<Undo2 />} label="Undo" />
                <ToolbarButton icon={<Redo2 />} label="Redo" />

                {separator}

                <ToolbarButton icon={<Outdent />} label="Outdent" onClick={onOutdent} />
                <ToolbarButton icon={<Indent />} label="Indent" onClick={onIndent} />

                {separator}

                <ToolbarButton icon={<Link2 />} label="Link Tasks" />
                <ToolbarButton icon={<Link2Off />} label="Unlink Tasks" />

                {separator}

                <ToolbarButton icon={<Trash2 />} label="Delete" onClick={onDeleteTask} />
                <ToolbarButton icon={<Type />} label="Text Style" />
                <ToolbarButton icon={<PaintBucket />} label="Color" />
                <ToolbarButton icon={<Hash />} label="WBS" />
                <ToolbarButton icon={<Diamond />} label="Milestone" />

                {separator}

                <ToolbarButton icon={<Scissors />} label="Cut" />
                <ToolbarButton icon={<Copy />} label="Copy" />
                <ToolbarButton icon={<Clipboard />} label="Paste" />

                {separator}

                <ToolbarButton icon={<Link />} label="Hyperlink" />
                <ToolbarButton icon={<FileText />} label="Notes" />
                <ToolbarButton icon={<MessageSquare />} label="Comments" />

                {separator}

                <ToolbarButton icon={<Columns />} label="Columns" />
                <ToolbarButton icon={<Table />} label="Grid" />
                <ToolbarButton icon={<Search />} label="Find" />

                {separator}

                <ToolbarButton icon={<Download />} label="Import" />
                <ToolbarButton icon={<Upload />} label="Export" />
                <ToolbarButton icon={<Printer />} label="Print" />

                {separator}

                <ToolbarButton icon={<Info />} label="Information" />
                <ToolbarButton icon={<Send />} label="Share" />
                <ToolbarButton icon={<Filter />} label="Filter" />
                <ToolbarButton icon={<Lock />} label="Critical Path" />
                <ToolbarButton icon={<Settings />} label="Settings" />
            </div>
        </div>
    );
};

export default PlanningToolbar;
