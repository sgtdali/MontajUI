import React from 'react';
import { ZoomOut, ZoomIn } from 'lucide-react';

const PlanningFooter: React.FC = () => {
    return (
        <footer className="h-6 flex items-center justify-between px-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 text-[10px] text-slate-500 dark:text-slate-400">
            <div className="flex gap-4">
                <span>Ready</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500"></span> Online</span>
            </div>
            <div className="flex gap-4 items-center">
                <span>Rows: 31</span>
                <span>Selected: 1</span>
                <div className="flex items-center gap-2">
                    <ZoomOut size={12} />
                    <div className="w-20 h-1 bg-slate-200 dark:bg-slate-700 rounded-full relative">
                        <div className="absolute left-1/2 -top-1 w-3 h-3 bg-white dark:bg-slate-400 border border-slate-300 dark:border-slate-600 rounded-full shadow-sm"></div>
                    </div>
                    <ZoomIn size={12} />
                </div>
            </div>
        </footer>
    );
};

export default PlanningFooter;
