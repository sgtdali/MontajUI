import React from 'react';
import { PlusCircle, UserPlus, RefreshCcw, Undo2, Redo2, Outdent, Indent, Link2, Link2Off, Trash2, Type, PaintBucket, Hash, Diamond, Scissors, Copy, Clipboard, Link, FileText, MessageSquare, Columns, Table, Search, Download, Upload, Printer, Info, Send, Filter, Lock, Settings } from 'lucide-react';

const PlanningToolbar: React.FC = () => {
    return (
        <div className="h-10 flex items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 shrink-0 overflow-x-auto hide-scrollbar">
            <div className="flex items-center gap-2">
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><PlusCircle size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><UserPlus size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><RefreshCcw size={18} /></button>

                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1"></div>

                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Undo2 size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Redo2 size={18} /></button>

                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1"></div>

                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Outdent size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Indent size={18} /></button>

                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1"></div>

                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Link2 size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Link2Off size={18} /></button>

                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1"></div>

                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Trash2 size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Type size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><PaintBucket size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Hash size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Diamond size={18} /></button>

                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1"></div>

                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Scissors size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Copy size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Clipboard size={18} /></button>

                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1"></div>

                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Link size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><FileText size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><MessageSquare size={18} /></button>

                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1"></div>

                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Columns size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Table size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Search size={18} /></button>

                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1"></div>

                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Download size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Upload size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Printer size={18} /></button>

                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1"></div>

                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Info size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Send size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Filter size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Lock size={18} /></button>
                <button className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><Settings size={18} /></button>
            </div>
        </div>
    );
};

export default PlanningToolbar;
