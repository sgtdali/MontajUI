import { useState, useMemo } from 'react';
import { Task, SelectedCell } from '../types';
import {
    parseTurkishDate,
    formatTurkishDate,
    addWorkingDays,
    getWorkingDaysCount
} from '../utils/dateUtils';

export const usePlanningTasks = () => {
    const [tasks, setTasks] = useState<Task[]>([
        { id: 1, name: 'Contracts', duration: '3 gün', start: '09.01.2026', finish: '13.01.2026', assigned: '', progress: '100%', priority: 'Medium', type: 'parent', color: 'blue' },
        { id: 2, name: 'Proposals', duration: '2 gün', start: '09.01.2026', finish: '12.01.2026', assigned: 'Mike Smith', progress: '100%', priority: 'Medium', type: 'child', color: 'blue', parentId: 1 },
        { id: 3, name: 'Documents Review', duration: '2 gün', start: '09.01.2026', finish: '12.01.2026', assigned: 'Mike Smith', progress: '100%', priority: 'Medium', type: 'child', color: 'blue', parentId: 1 },
        { id: 6, name: 'Design', duration: '19 gün', start: '14.01.2026', finish: '09.02.2026', assigned: '', progress: '66%', priority: 'Medium', type: 'parent', color: 'green' },
        { id: 7, name: 'Feasibility Study', duration: '4 gün', start: '14.01.2026', finish: '19.01.2026', assigned: 'Jennifer Jones', progress: '100%', priority: 'Medium', type: 'child', color: 'green', parentId: 6 },
        { id: 11, name: 'Construction', duration: '95 gün', start: '05.02.2026', finish: '18.06.2026', assigned: '', progress: '0%', priority: 'Medium', type: 'parent', color: 'orange' },
    ]);

    const [emptyRowValues, setEmptyRowValues] = useState<Record<string, any>>({});
    const [collapsedIds, setCollapsedIds] = useState<Set<number>>(new Set());
    const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null);

    const recalculateParents = (currentTasks: Task[]) => {
        let updatedTasks = [...currentTasks];
        let changed = false;

        const parentIds = new Set(updatedTasks.map(t => t.parentId).filter(Boolean) as number[]);

        updatedTasks = updatedTasks.map(t => {
            const shouldBeParent = parentIds.has(t.id);
            if (shouldBeParent && t.type !== 'parent') {
                changed = true;
                return { ...t, type: 'parent' as const };
            }
            if (!shouldBeParent && t.type === 'parent') {
                changed = true;
                return { ...t, type: 'child' as const };
            }
            return t;
        });

        updatedTasks.forEach((parent, pIdx) => {
            if (parent.type !== 'parent') return;

            const children = updatedTasks.filter(t => t.parentId === parent.id);
            if (children.length === 0) return;

            let minStart: Date | null = null;
            let maxFinish: Date | null = null;
            let totalProgress = 0;

            children.forEach(child => {
                const start = parseTurkishDate(child.start);
                const finish = parseTurkishDate(child.finish);
                const progress = parseInt(child.progress) || 0;

                if (!isNaN(start.getTime())) {
                    if (!minStart || start < minStart) minStart = start;
                }
                if (!isNaN(finish.getTime())) {
                    if (!maxFinish || finish > maxFinish) maxFinish = finish;
                }
                totalProgress += progress;
            });

            const avgProgress = Math.round(totalProgress / children.length);
            const newStartStr = minStart ? formatTurkishDate(minStart) : parent.start;
            const newFinishStr = maxFinish ? formatTurkishDate(maxFinish) : parent.finish;
            const newProgressStr = `${avgProgress}%`;

            let newDuration = parent.duration;
            if (minStart && maxFinish) {
                const days = getWorkingDaysCount(minStart, maxFinish);
                newDuration = `${days} gün`;
            }

            if (parent.start !== newStartStr || parent.finish !== newFinishStr || parent.duration !== newDuration || parent.progress !== newProgressStr) {
                updatedTasks[pIdx] = {
                    ...parent,
                    start: newStartStr,
                    finish: newFinishStr,
                    duration: newDuration,
                    progress: newProgressStr
                };
                changed = true;
            }
        });

        return changed ? updatedTasks : currentTasks;
    };

    const handleTaskUpdate = (taskId: number | string, field: string, value: string) => {
        const isPlaceholder = typeof taskId === 'string' && taskId.startsWith('empty');

        setTasks(prev => {
            let nextTasks = [...prev];
            if (!isPlaceholder) {
                nextTasks = nextTasks.map(t => {
                    if (t.id === taskId) {
                        let updatedTask = { ...t, [field]: value };

                        if (t.type !== 'parent') {
                            const start = parseTurkishDate(updatedTask.start);
                            if (!isNaN(start.getTime())) {
                                if (field === 'duration') {
                                    const days = parseInt(value) || 1;
                                    const newFinish = addWorkingDays(start, days);
                                    updatedTask.finish = formatTurkishDate(newFinish);
                                    updatedTask.duration = `${days} gün`;
                                } else if (field === 'finish') {
                                    const finish = parseTurkishDate(value);
                                    if (!isNaN(finish.getTime())) {
                                        const days = getWorkingDaysCount(start, finish);
                                        updatedTask.duration = `${days} gün`;
                                    }
                                } else if (field === 'start') {
                                    const oldDurationMatch = t.duration.match(/(\d+)/);
                                    const oldDays = oldDurationMatch ? parseInt(oldDurationMatch[1]) : 1;
                                    const newFinish = addWorkingDays(start, oldDays);
                                    updatedTask.finish = formatTurkishDate(newFinish);
                                }
                            }
                        }
                        return updatedTask;
                    }
                    return t;
                });
            } else {
                if (field === 'name' && value.trim() !== '') {
                    const todayStr = formatTurkishDate(new Date());
                    const newTask: Task = {
                        id: Math.max(0, ...prev.map(t => t.id)) + 1,
                        name: value,
                        duration: '1 gün',
                        start: todayStr,
                        finish: todayStr,
                        progress: '0%',
                        priority: 'Medium',
                        type: 'child',
                        color: 'blue',
                        ...emptyRowValues[taskId]
                    };
                    nextTasks = [...prev, newTask];

                    setEmptyRowValues(ev => {
                        const n = { ...ev };
                        delete n[taskId];
                        return n;
                    });
                    setSelectedCell({ taskId: newTask.id, field });
                } else {
                    setEmptyRowValues(ev => ({
                        ...ev,
                        [taskId]: { ...ev[taskId], [field]: value }
                    }));
                    return prev;
                }
            }
            return recalculateParents(nextTasks);
        });
    };

    const handleIndent = () => {
        if (!selectedCell || typeof selectedCell.taskId !== 'number') return;

        setTasks(prev => {
            const idx = prev.findIndex(t => t.id === selectedCell.taskId);
            if (idx <= 0) return prev;

            const currentTask = prev[idx];
            const prevTask = prev[idx - 1];

            if (currentTask.parentId === prevTask.id) return prev;

            const nextTasks = [...prev];
            nextTasks[idx] = { ...currentTask, parentId: prevTask.id, type: 'child' };
            nextTasks[idx - 1] = { ...prevTask, type: 'parent' };

            return recalculateParents(nextTasks);
        });
    };

    const handleOutdent = () => {
        if (!selectedCell || typeof selectedCell.taskId !== 'number') return;

        setTasks(prev => {
            const idx = prev.findIndex(t => t.id === selectedCell.taskId);
            if (idx === -1) return prev;

            const currentTask = prev[idx];
            if (!currentTask.parentId) return prev;

            const currentParent = prev.find(t => t.id === currentTask.parentId);

            const nextTasks = [...prev];
            nextTasks[idx] = { ...currentTask, parentId: currentParent?.parentId };

            return recalculateParents(nextTasks);
        });
    };

    const toggleTaskExpand = (taskId: number) => {
        setCollapsedIds(prev => {
            const next = new Set(prev);
            if (next.has(taskId)) next.delete(taskId);
            else next.add(taskId);
            return next;
        });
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

    return {
        tasks,
        setTasks,
        emptyRowValues,
        setEmptyRowValues,
        collapsedIds,
        setCollapsedIds,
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
    };
};
