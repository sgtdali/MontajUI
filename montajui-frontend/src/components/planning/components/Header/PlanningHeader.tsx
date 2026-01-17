import React from 'react';
import { List, LayoutDashboard, BarChart3, Grid3X3, TrendingUp, Calendar, Folder, Contrast, Search } from 'lucide-react';

interface PlanningHeaderProps {
    isDark: boolean;
    toggleDarkMode: () => void;
}

const PlanningHeader: React.FC<PlanningHeaderProps> = ({ isDark, toggleDarkMode }) => {
    return (
        <header className="h-14 flex items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
            <div className="flex items-center gap-4">
                <h1 className="text-lg font-semibold flex items-center gap-2">
                    Construction Schedule
                    <span className="bg-teal-500 text-white text-[10px] px-1.5 py-0.5 rounded uppercase font-bold">VU</span>
                </h1>
                <nav className="flex items-center gap-1 ml-6 h-14">
                    <button className="px-3 h-full flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-primary dark:text-slate-400">
                        <List size={14} /> LIST
                    </button>
                    <button className="px-3 h-full flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-primary dark:text-slate-400 border-b-2 border-transparent">
                        <LayoutDashboard size={14} /> BOARD
                    </button>
                    <button className="px-3 h-full flex items-center gap-1.5 text-xs font-medium text-primary border-b-2 border-primary">
                        <BarChart3 size={14} /> GANTT
                    </button>
                    <button className="px-3 h-full flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-primary dark:text-slate-400">
                        <Grid3X3 size={14} /> SHEET
                    </button>
                    <button className="px-3 h-full flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-primary dark:text-slate-400">
                        <TrendingUp size={14} /> DASHBOARD
                    </button>
                    <button className="px-3 h-full flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-primary dark:text-slate-400">
                        <Calendar size={14} /> CALENDAR
                    </button>
                    <button className="px-3 h-full flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-primary dark:text-slate-400">
                        <Folder size={14} /> FILES
                    </button>
                </nav>
            </div>
            <div className="flex items-center gap-4">
                <span className="text-xs text-slate-500 dark:text-slate-400">17 days left in trial</span>
                <button className="bg-blue-600 text-white text-xs font-semibold px-4 py-2 rounded hover:bg-blue-700 transition-colors">Buy Now</button>
                <button className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded" onClick={toggleDarkMode}>
                    <Contrast size={20} />
                </button>
                <button className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded">
                    <Search size={20} />
                </button>
            </div>
        </header>
    );
};

export default PlanningHeader;
