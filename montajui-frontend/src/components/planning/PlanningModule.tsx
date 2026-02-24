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

// Hooks
import { usePlanningTasks } from './hooks/usePlanningTasks';
import { useColumnManagement } from './hooks/useColumnManagement';

// Utils & Types
import { TimelineSettings } from './types';
import { generateTimelineDates } from './utils/dateUtils';

// Styles
import './PlanningModule.css';

const PlanningModule: React.FC = () => {
    // --- UI State ---
    const [isDark, setIsDark] = useState(false);
    const [showTimelineModal, setShowTimelineModal] = useState(false);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [datePickerPos, setDatePickerPos] = useState({ top: 0, left: 0 });
    const [viewDate, setViewDate] = useState(new Date(2026, 0, 1));
    const [showManageColumns, setShowManageColumns] = useState(false);

    const [timelineSettings, setTimelineSettings] = useState<TimelineSettings>({
        fromDate: '2025-12-29',
        toDate: '2026-02-29',
        topTier: 'Weeks',
        topFormat: "Jan 1 '20",
        bottomTier: 'None',
        bottomFormat: 'None'
    });

    // --- Business Logic Hooks ---
    const {
        tasks,
        setTasks,
        emptyRowValues,
        collapsedIds,
        selectedCell,
        setSelectedCell,
        visibleTasks,
        projectRange,
        handleTaskUpdate,
        handleIndent,
        handleOutdent,
        toggleTaskExpand,
        handleAddTask,
        handleDeleteTask,
        recalculateParents
    } = usePlanningTasks();

    const {
        visibleColumns,
        setVisibleColumns,
        handleColumnResize,
        addCustomColumn,
        toggleColumn,
        visibleTableWidth
    } = useColumnManagement();

    // --- Refs ---
    const tableContainerRef = useRef<HTMLDivElement>(null);
    const ganttContainerRef = useRef<HTMLDivElement>(null);

    // --- Utility Calculations ---
    const dates = useMemo(() =>
        generateTimelineDates(timelineSettings.fromDate, timelineSettings.toDate),
        [timelineSettings.fromDate, timelineSettings.toDate]);

    const totalWidth = dates.length * 40;

    // --- UI Handlers ---
    const toggleDarkMode = () => {
        setIsDark(!isDark);
        document.documentElement.classList.toggle('dark');
    };

    const handleScroll = (e: React.UIEvent<HTMLDivElement>, source: 'table' | 'gantt') => {
        const scrollTop = e.currentTarget.scrollTop;
        const target = source === 'table' ? ganttContainerRef.current : tableContainerRef.current;
        if (target && target.scrollTop !== scrollTop) {
            target.scrollTop = scrollTop;
        }
    };

    const handleDateSelect = (day: number) => {
        if (!selectedCell) return;

        const m = viewDate.getMonth() + 1;
        const y = viewDate.getFullYear();
        const formattedDate = `${day < 10 ? '0' + day : day}.${m < 10 ? '0' + m : m}.${y}`;
        const { taskId, field } = selectedCell;

        if (typeof taskId === 'number' || !taskId.toString().startsWith('empty')) {
            setTasks(prev => {
                const nextTasks = prev.map(t => t.id === taskId ? { ...t, [field]: formattedDate } : t);
                return recalculateParents(nextTasks);
            });
        } else {
            // Updated directly via props in handleTaskUpdate if promoted, 
            // but for empty rows we just keep values for now.
            // (Shared with handleTaskUpdate logic in the hook usually, but simplified here for direct state)
            // Note: In usePlanningTasks, handleTaskUpdate is the source of truth.
            // Here we just mimic the update for date selection.
            handleTaskUpdate(taskId, field, formattedDate);
        }
        setShowDatePicker(false);
    };

    return (
        <div className={`h-screen flex flex-col overflow-hidden bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 ${isDark ? 'dark' : ''}`}>
            <PlanningHeader isDark={isDark} toggleDarkMode={toggleDarkMode} />
            <PlanningToolbar
                onIndent={handleIndent}
                onOutdent={handleOutdent}
                onAddTask={() => handleAddTask('new')}
                onDeleteTask={() => selectedCell && handleDeleteTask(selectedCell.taskId)}
            />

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
                toggleColumn={toggleColumn}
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
