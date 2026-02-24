import { Task } from '../../types';
import { parseTurkishDate } from '../../utils/dateUtils';

interface GanttChartProps {
    containerRef: React.RefObject<HTMLDivElement>;
    onScroll: (e: React.UIEvent<HTMLDivElement>) => void;
    dates: any[];
    totalWidth: number;
    onHeaderClick: () => void;
    tasks: Task[];
}

const GanttChart: React.FC<GanttChartProps> = ({ containerRef, onScroll, dates, totalWidth, onHeaderClick, tasks }) => {
    const renderTaskBar = (task: Task) => {
        if (!task.start || !task.finish || dates.length === 0) return null;

        const startDate = parseTurkishDate(task.start);
        const finishDate = parseTurkishDate(task.finish);
        const timelineStart = dates[0].fullDate;

        if (isNaN(startDate.getTime()) || isNaN(finishDate.getTime())) return null;

        // Calculate position relative to timeline start
        const diffFromStart = Math.round((startDate.getTime() - timelineStart.getTime()) / (1000 * 3600 * 24));
        const duration = Math.round((finishDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24)) + 1;

        if (duration <= 0) return null;

        const left = diffFromStart * 40;
        const width = duration * 40;

        // Visual properties
        const isParent = task.type === 'parent';
        const bgColor = task.color === 'blue' ? 'bg-blue-500' : task.color === 'green' ? 'bg-green-500' : 'bg-orange-500';
        const lightBg = task.color === 'blue' ? 'bg-blue-200' : task.color === 'green' ? 'bg-green-200' : 'bg-orange-200';

        // Progress width
        const progressVal = parseInt(task.progress) || 0;
        const progressWidth = `${progressVal}%`;

        return (
            <div className="absolute h-full flex items-center pointer-events-none" style={{ left: `${left}px`, width: `${width}px` }}>
                <div className={`relative flex items-center w-full ${isParent ? 'h-2' : 'h-5'} rounded-sm overflow-visible pointer-events-auto cursor-pointer group`}>
                    {/* Shadow/Track */}
                    <div className={`absolute inset-0 ${lightBg} opacity-30 rounded-sm`}></div>

                    {/* Main Bar / Progress Fill */}
                    <div className={`absolute inset-y-0 left-0 ${bgColor} rounded-sm overflow-hidden`} style={{ width: progressWidth }}>
                        {/* Subtle stripe pattern for progress if needed */}
                    </div>

                    {/* Full Border for parent or child */}
                    <div className={`absolute inset-0 border ${task.color === 'blue' ? 'border-blue-600' : task.color === 'green' ? 'border-green-600' : 'border-orange-600'} rounded-sm opacity-50`}></div>

                    {/* Label (Always visible, positions itself outside if bar is small) */}
                    <div className="absolute left-full ml-3 flex items-center gap-2 whitespace-nowrap">
                        <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
                            {task.name}
                        </span>
                        <span className="text-[10px] font-medium text-slate-400">
                            {task.progress} {task.assigned ? `· ${task.assigned}` : ''}
                        </span>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div
            ref={containerRef}
            onScroll={onScroll}
            className="h-full bg-white dark:bg-slate-900 relative overflow-auto custom-scrollbar"
        >
            <div style={{ width: `${totalWidth}px`, minWidth: '100%', height: '100%' }}>
                <div
                    className="planning-header-row overflow-hidden flex flex-col border-b border-slate-200 dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-900 sticky top-0 z-10 cursor-pointer"
                    onClick={onHeaderClick}
                >
                    {/* Top Tier: Week Dates */}
                    <div className="flex h-5 border-b border-slate-200 dark:border-slate-800">
                        {dates.map((date, idx) => {
                            const dayOfWeek = date.fullDate.getDay(); // 0: Sun, 1: Mon
                            const isMonday = dayOfWeek === 1;
                            const isFirst = idx === 0;

                            return (
                                <div
                                    key={`top-${idx}`}
                                    className={`w-10 min-w-[40px] flex-shrink-0 flex items-center px-1 text-[9px] font-bold text-slate-600 dark:text-slate-400 border-r border-slate-100 dark:border-slate-800/50
                                        ${isMonday ? 'text-blue-600 dark:text-blue-400' : ''}`}
                                >
                                    {(isMonday || isFirst) && (
                                        <span className="whitespace-nowrap">
                                            {date.fullDate.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' })}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Bottom Tier: Day Initials */}
                    <div className="flex h-5">
                        {dates.map((date, idx) => {
                            const today = new Date();
                            today.setHours(0, 0, 0, 0);
                            const isToday = date.fullDate.getTime() === today.getTime();
                            const dayOfWeek = date.fullDate.getDay();
                            const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

                            const dayInitials = ['P', 'P', 'S', 'Ç', 'P', 'C', 'C'];
                            const initial = dayInitials[dayOfWeek];

                            return (
                                <div
                                    key={`bottom-${idx}`}
                                    className={`w-10 min-w-[40px] flex-shrink-0 flex items-center justify-center text-[9px] font-bold border-r border-slate-200 dark:border-slate-700 h-full
                                        ${isToday ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400' :
                                            isWeekend ? 'bg-slate-200/50 dark:bg-slate-800/80 text-slate-500' : 'text-slate-400'}`}
                                >
                                    <span>{initial}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
                <div className="relative gantt-grid" style={{ minHeight: 'calc(100% - 40px)' }}>
                    {/* Weekend Highlights */}
                    {dates.map((date, idx) => {
                        const dayOfWeek = date.fullDate.getDay();
                        if (dayOfWeek === 0 || dayOfWeek === 6) {
                            return (
                                <div
                                    key={`weekend-${idx}`}
                                    className="absolute top-0 bottom-0 z-0 pointer-events-none bg-slate-100/30 dark:bg-slate-800/20"
                                    style={{ left: `${idx * 40}px`, width: '40px' }}
                                />
                            );
                        }
                        return null;
                    })}

                    {/* Today Column Highlight */}
                    {(() => {
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        const firstDate = dates[0]?.fullDate;
                        if (firstDate) {
                            const diffTime = today.getTime() - firstDate.getTime();
                            const diffDays = Math.round(diffTime / (1000 * 3600 * 24));
                            const todayPos = diffDays * 40;

                            if (diffDays >= 0 && diffDays < dates.length) {
                                return (
                                    <div
                                        className="absolute top-0 bottom-0 z-0 pointer-events-none bg-amber-500/10 border-x border-amber-500/15"
                                        style={{ left: `${todayPos}px`, width: '40px' }}
                                    />
                                );
                            }
                        }
                        return null;
                    })()}

                    {/* Render rows for current visible tasks */}
                    {tasks.map(task => (
                        <div key={task.id} className="planning-task-row border-b border-slate-100 dark:border-slate-800 flex items-center px-4 relative">
                            {renderTaskBar(task)}
                        </div>
                    ))}

                    {/* SVG Connections (Disabled for now as they are very static) */}
                    {/* <svg className="absolute top-0 left-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg">
                        ...
                    </svg> */}

                    {/* Empty Rows - Synchronized with TaskTable */}
                    {Array.from({ length: Math.max(0, 50 - tasks.length) }).map((_, i) => (
                        <div key={`empty-gantt-${i}`} className="planning-task-row border-b border-slate-100 dark:border-slate-800 flex items-center px-4 relative"></div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default GanttChart;
