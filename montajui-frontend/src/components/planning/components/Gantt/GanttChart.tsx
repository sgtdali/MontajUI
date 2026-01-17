import { Task } from '../../types';

interface GanttChartProps {
    dates: any[];
    totalWidth: number;
    onHeaderClick: () => void;
    tasks: Task[];
}

const GanttChart: React.FC<GanttChartProps> = ({ dates, totalWidth, onHeaderClick, tasks }) => {
    // Map of hardcoded task bars for demonstration (matching original IDs)
    const taskBars: Record<number, React.ReactNode> = {
        1: <><div className="absolute left-10 w-40 h-2 bg-blue-400 rounded-sm"></div><span className="absolute left-52 text-[10px] font-medium text-slate-600 dark:text-slate-400">Contracts 100%</span></>,
        2: <><div className="absolute left-10 w-24 h-5 bg-blue-500 rounded-sm"></div><span className="absolute left-36 text-[10px] font-medium text-slate-600 dark:text-slate-400">Proposals 100% Mike Smith</span></>,
        3: <><div className="absolute left-10 w-24 h-5 bg-blue-500 rounded-sm"></div><span className="absolute left-36 text-[10px] font-medium text-slate-600 dark:text-slate-400">Documents Review 100% Mike Smith</span></>,
        6: <><div className="absolute left-42 w-64 h-2 bg-green-400 rounded-sm"></div><span className="absolute left-[520px] text-[10px] font-medium text-slate-600 dark:text-slate-400">Design 66%</span></>,
        7: <><div className="absolute left-42 w-32 h-5 bg-green-500 rounded-sm"></div><span className="absolute left-[300px] text-[10px] font-medium text-slate-600 dark:text-slate-400">Feasibility Study 100% Jennifer Jones</span></>,
    };

    return (
        <div className="h-full bg-white dark:bg-slate-900 relative overflow-auto">
            <div style={{ width: `${totalWidth}px`, minWidth: '100%', height: '100%' }}>
                <div
                    className="h-10 flex border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 sticky top-0 z-10 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                    onClick={onHeaderClick}
                >
                    <div className="flex">
                        {dates.map((date, idx) => (
                            <div key={idx} className="w-20 min-w-[80px] flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-slate-400 border-r border-slate-200 dark:border-slate-700">
                                <div className="flex flex-col items-center">
                                    <span className="text-slate-600 dark:text-slate-300">{date.day}</span>
                                    <span>{date.month}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="relative gantt-grid" style={{ minHeight: 'calc(100% - 40px)' }}>
                    {/* Render rows for current visible tasks */}
                    {tasks.map(task => (
                        <div key={task.id} className="h-8 border-b border-slate-100 dark:border-slate-800 flex items-center px-4 relative">
                            {taskBars[task.id]}
                        </div>
                    ))}

                    {/* SVG Connections (Disabled for now as they are very static) */}
                    {/* <svg className="absolute top-0 left-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg">
                        ...
                    </svg> */}

                    {/* Empty Rows */}
                    {Array.from({ length: 20 }).map((_, i) => (
                        <div key={`empty-gantt-${i}`} className="h-8 border-b border-slate-100 dark:border-slate-800"></div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default GanttChart;
