import React, { useState, useMemo, useRef } from 'react';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '../ui/resizable';

// Sub-components
import PlanningHeader from './components/Header/PlanningHeader';
import PlanningToolbar from './components/Toolbar/PlanningToolbar';
import PlanningFooter from './components/PlanningFooter';
import TaskTable from './components/Table/TaskTable';
import GanttChart from './components/Gantt/GanttChart';
import TimelineSettingsModal from './components/Modals/TimelineSettingsModal';
import ManageColumnsModal from './components/Modals/ManageColumnsModal';
import CustomDatePicker from './components/Shared/CustomDatePicker';

// Utils & Types
import { Task, TimelineSettings, SelectedCell, ColumnVisibility } from './types';
import { generateTimelineDates, parseTurkishDate, formatTurkishDate } from './utils/dateUtils';

// Styles
import './PlanningModule.css';

const PlanningModule: React.FC = () => {
    // --- State ---
    const [isDark, setIsDark] = useState(false);
    const [showTimelineModal, setShowTimelineModal] = useState(false);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [datePickerPos, setDatePickerPos] = useState({ top: 0, left: 0 });
    const [viewDate, setViewDate] = useState(new Date(2026, 0, 1));
    const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null);
    const [showManageColumns, setShowManageColumns] = useState(false);

    const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility[]>([
        { id: 'name', label: 'Task Name', visible: true, width: 250 },
        { id: 'duration', label: 'Duration', visible: true, width: 100 },
        { id: 'start', label: 'Planned Start Date', visible: true, width: 120 },
        { id: 'finish', label: 'Planned Finish Date', visible: true, width: 120 },
        { id: 'assigned', label: 'Assigned', visible: true, width: 150 },
        { id: 'progress', label: 'Percent Complete', visible: true, width: 120 },
        { id: 'priority', label: 'Priority', visible: true, width: 100 },
        { id: 'actualCost', label: 'Actual Cost', visible: true, width: 120 },
        { id: 'actualDuration', label: 'Actual Duration', visible: false, width: 120 },
        { id: 'actualFinish', label: 'Actual Finish Date', visible: false, width: 120 },
        { id: 'actualHours', label: 'Actual Hours', visible: true, width: 120 },
        { id: 'actualResourceCost', label: 'Actual Resource Cost', visible: true, width: 150 },
        { id: 'actualStart', label: 'Actual Start Date', visible: false, width: 120 },
        { id: 'baselineFinish', label: 'Baseline Finish Date', visible: false, width: 120 },
        { id: 'baselineStart', label: 'Baseline Start Date', visible: false, width: 120 },
        { id: 'complete', label: 'Complete', visible: true, width: 100 },
        { id: 'info', label: 'Info', visible: true, width: 150 },
        { id: 'linkedFrom', label: 'Linked From', visible: true, width: 150 },
        { id: 'linkedTo', label: 'Linked To', visible: true, width: 150 },
        { id: 'milestone', label: 'Milestone', visible: true, width: 100 },
        { id: 'plannedCost', label: 'Planned Cost', visible: true, width: 120 },
        { id: 'plannedHours', label: 'Planned Hours', visible: true, width: 120 },
        { id: 'plannedResourceCost', label: 'Planned Resource Cost', visible: true, width: 150 },
        { id: 'remainingHours', label: 'Remaining Hours', visible: false, width: 120 },
        { id: 'status', label: 'Status', visible: true, width: 100 },
        { id: 'tags', label: 'Tags', visible: false, width: 120 },
        { id: 'type', label: 'Task Type', visible: false, width: 100 },
        { id: 'wbs', label: 'WBS', visible: false, width: 100 },
    ]);

    const handleColumnResize = (id: string, newWidth: number) => {
        setVisibleColumns(prev => prev.map(col => col.id === id ? { ...col, width: newWidth } : col));
    };

    const tableContainerRef = useRef<HTMLDivElement>(null);
    const ganttContainerRef = useRef<HTMLDivElement>(null);

    const handleScroll = (e: React.UIEvent<HTMLDivElement>, source: 'table' | 'gantt') => {
        const scrollTop = e.currentTarget.scrollTop;
        if (source === 'table' && ganttContainerRef.current) {
            if (ganttContainerRef.current.scrollTop !== scrollTop) {
                ganttContainerRef.current.scrollTop = scrollTop;
            }
        } else if (source === 'gantt' && tableContainerRef.current) {
            if (tableContainerRef.current.scrollTop !== scrollTop) {
                tableContainerRef.current.scrollTop = scrollTop;
            }
        }
    };

    const addCustomColumn = (name: string, type: string) => {
        const id = name.toLowerCase().replace(/\s+/g, '-');
        setVisibleColumns(prev => [...prev, { id, label: name, visible: true, custom: true, type }]);
    };

    const [timelineSettings, setTimelineSettings] = useState<TimelineSettings>({
        fromDate: '2025-12-29',
        toDate: '2026-02-29',
        topTier: 'Weeks',
        topFormat: "Jan 1 '20",
        bottomTier: 'None',
        bottomFormat: 'None'
    });

    const [collapsedIds, setCollapsedIds] = useState<Set<number>>(new Set());

    const [tasks, setTasks] = useState<Task[]>([
        { id: 1, name: 'Contracts', duration: '3 days', start: '09.01.2026', finish: '14.01.2026', assigned: '', progress: '100%', priority: 'Medium', type: 'parent', color: 'blue' },
        { id: 2, name: 'Proposals', duration: '2 days', start: '09.01.2026', finish: '12.01.2026', assigned: 'Mike Smith', progress: '100%', priority: 'Medium', type: 'child', color: 'blue', parentId: 1 },
        { id: 3, name: 'Documents Review', duration: '2 days', start: '09.01.2026', finish: '12.01.2026', assigned: 'Mike Smith', progress: '100%', priority: 'Medium', type: 'child', color: 'blue', parentId: 1 },
        { id: 6, name: 'Design', duration: '19 days', start: '14.01.2026', finish: '09.02.2026', assigned: '', progress: '66%', priority: 'Medium', type: 'parent', color: 'green' },
        { id: 7, name: 'Feasibility Study', duration: '4 days', start: '14.01.2026', finish: '19.01.2026', assigned: 'Jennifer Jones', progress: '100%', priority: 'Medium', type: 'child', color: 'green', parentId: 6 },
        { id: 11, name: 'Construction', duration: '95 days', start: '05.02.2026', finish: '18.06.2026', assigned: '', progress: '0%', priority: 'Medium', type: 'parent', color: 'orange' },
    ]);

    const [emptyRowValues, setEmptyRowValues] = useState<Record<string, any>>({});

    // --- Memos/Calculations ---
    const dates = useMemo(() =>
        generateTimelineDates(timelineSettings.fromDate, timelineSettings.toDate),
        [timelineSettings.fromDate, timelineSettings.toDate]);

    const visibleTasks = useMemo(() => {
        return tasks
            .map((task, index) => ({ ...task, originalIndex: index + 1 }))
            .filter(task => {
                if (!task.parentId) return true;
                return !collapsedIds.has(task.parentId);
            });
    }, [tasks, collapsedIds]);

    const projectRange = useMemo(() => {
        const startDates = tasks.map(t => parseTurkishDate(t.start).getTime()).filter(t => !isNaN(t));
        const endDates = tasks.map(t => parseTurkishDate(t.finish).getTime()).filter(t => !isNaN(t));

        if (startDates.length === 0) return { start: '09.01.2026', end: '07.07.2026' };

        const minStart = new Date(Math.min(...startDates));
        const maxFinish = new Date(Math.max(...endDates));

        return {
            start: formatTurkishDate(minStart),
            end: formatTurkishDate(maxFinish)
        };
    }, [tasks]);

    const visibleTableWidth = useMemo(() => {
        const colsWidth = visibleColumns
            .filter(c => c.visible)
            .reduce((sum, col) => sum + (col.width || 150), 0);
        return colsWidth + 40; // 40 for the index column
    }, [visibleColumns]);

    const totalWidth = dates.length * 80;

    // --- Handlers ---
    const toggleDarkMode = () => {
        setIsDark(!isDark);
        document.documentElement.classList.toggle('dark');
    };

    const handleDateSelect = (day: number) => {
        if (!selectedCell) return;

        const m = viewDate.getMonth() + 1;
        const y = viewDate.getFullYear();
        const formattedDate = `${day < 10 ? '0' + day : day}.${m < 10 ? '0' + m : m}.${y}`;
        const { taskId, field } = selectedCell;

        if (typeof taskId === 'number' || !taskId.toString().startsWith('empty')) {
            setTasks(prev => prev.map(t => t.id === taskId ? { ...t, [field]: formattedDate } : t));
        } else {
            setEmptyRowValues(prev => ({
                ...prev,
                [taskId]: { ...prev[taskId], [field]: formattedDate }
            }));
        }
        setShowDatePicker(false);
    };

    const toggleColumn = (id: string) => {
        setVisibleColumns(prev => prev.map(col => col.id === id ? { ...col, visible: !col.visible } : col));
    };

    const toggleTaskExpand = (taskId: number) => {
        setCollapsedIds(prev => {
            const next = new Set(prev);
            if (next.has(taskId)) next.delete(taskId);
            else next.add(taskId);
            return next;
        });
    };

    const handleTaskUpdate = (taskId: number | string, field: string, value: string) => {
        const isPlaceholder = typeof taskId === 'string' && taskId.startsWith('empty');

        if (!isPlaceholder) {
            setTasks(prev => prev.map(t => t.id === taskId ? { ...t, [field]: value } : t));
        } else {
            // If the user typed in a placeholder row
            if (field === 'name' && value.trim() !== '') {
                // Auto-promote to a real task
                const todayStr = formatTurkishDate(new Date());
                const newTask: Task = {
                    id: Math.max(0, ...tasks.map(t => t.id)) + 1,
                    name: value,
                    duration: '1 gün',
                    start: todayStr,
                    finish: todayStr,
                    progress: '0%',
                    priority: 'Medium',
                    type: 'child',
                    color: 'blue',
                    ...emptyRowValues[taskId] // Merge any other fields they might have filled
                };

                setTasks(prev => [...prev, newTask]);
                setEmptyRowValues(prev => {
                    const next = { ...prev };
                    delete next[taskId];
                    return next;
                });

                // Update selection to the new real task so they can keep typing
                setSelectedCell({ taskId: newTask.id, field });
            } else {
                // Just keep it in emptyRowValues for now
                setEmptyRowValues(prev => ({
                    ...prev,
                    [taskId]: { ...prev[taskId], [field]: value }
                }));
            }
        }
    };

    const handleAddTask = (taskId: number | string) => {
        const todayStr = formatTurkishDate(new Date());
        const newTask: Task = {
            id: Math.max(0, ...tasks.map(t => t.id)) + 1,
            name: 'Yeni Görev',
            duration: '1 gün',
            start: todayStr,
            finish: todayStr,
            assigned: '',
            progress: '0%',
            priority: 'Medium',
            type: 'child',
            color: 'blue'
        };

        setTasks(prev => {
            if (typeof taskId === 'number') {
                const index = prev.findIndex(t => t.id === taskId);
                if (index !== -1) {
                    const newTasks = [...prev];
                    newTasks.splice(index, 0, newTask);
                    return newTasks;
                }
            }
            return [...prev, newTask];
        });
    };

    const handleDeleteTask = (taskId: number | string) => {
        if (typeof taskId === 'number' || !taskId.toString().startsWith('empty')) {
            setTasks(prev => prev.filter(t => t.id !== taskId));
        } else {
            setEmptyRowValues(prev => {
                const next = { ...prev };
                delete next[taskId];
                return next;
            });
        }
        setSelectedCell(null);
    };

    return (
        <div className={`h-screen flex flex-col overflow-hidden bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 ${isDark ? 'dark' : ''}`}>
            <PlanningHeader isDark={isDark} toggleDarkMode={toggleDarkMode} />
            <PlanningToolbar />

            <main className="flex-1 flex overflow-hidden">
                <ResizablePanelGroup direction="horizontal">
                    <ResizablePanel defaultSize={50} minSize={20}>
                        <TaskTable
                            containerRef={tableContainerRef}
                            onScroll={(e) => handleScroll(e, 'table')}
                            tasks={visibleTasks}
                            emptyRowValues={emptyRowValues}
                            selectedCell={selectedCell}
                            setSelectedCell={setSelectedCell}
                            setDatePickerPos={setDatePickerPos}
                            setShowDatePicker={setShowDatePicker}
                            visibleColumns={visibleColumns}
                            tableWidth={visibleTableWidth}
                            onManageColumns={() => setShowManageColumns(true)}
                            onReorderColumns={setVisibleColumns}
                            onColumnResize={handleColumnResize}
                            onTaskUpdate={handleTaskUpdate}
                            onAddTask={handleAddTask}
                            onDeleteTask={handleDeleteTask}
                            collapsedIds={collapsedIds}
                            toggleTaskExpand={toggleTaskExpand}
                            totalTaskCount={tasks.length}
                        />
                    </ResizablePanel>

                    <ResizableHandle withHandle className="w-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-blue-500 transition-colors" />

                    <ResizablePanel defaultSize={50} minSize={20}>
                        <GanttChart
                            containerRef={ganttContainerRef}
                            onScroll={(e) => handleScroll(e, 'gantt')}
                            dates={dates}
                            totalWidth={totalWidth}
                            onHeaderClick={() => setShowTimelineModal(true)}
                            tasks={visibleTasks}
                        />
                    </ResizablePanel>
                </ResizablePanelGroup>
            </main>

            <PlanningFooter />

            <TimelineSettingsModal
                show={showTimelineModal}
                onClose={() => setShowTimelineModal(false)}
                settings={timelineSettings}
                onSave={(newSettings) => {
                    setTimelineSettings(newSettings);
                    setShowTimelineModal(false);
                }}
                projectRange={projectRange}
            />

            <ManageColumnsModal
                show={showManageColumns}
                onClose={() => setShowManageColumns(false)}
                columns={visibleColumns}
                toggleColumn={(id) => {
                    setVisibleColumns(prev => prev.map(c => c.id === id ? { ...c, visible: !c.visible } : c));
                }}
                onCreateColumn={addCustomColumn}
            />

            {showDatePicker && (
                <>
                    <CustomDatePicker
                        viewDate={viewDate}
                        setViewDate={setViewDate}
                        handleDateSelect={handleDateSelect}
                        onClose={() => setShowDatePicker(false)}
                        position={datePickerPos}
                    />
                    <div className="fixed inset-0 z-[190]" onClick={() => setShowDatePicker(false)} />
                </>
            )}
        </div>
    );
};

export default PlanningModule;
