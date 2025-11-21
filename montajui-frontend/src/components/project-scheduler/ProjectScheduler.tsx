import { arrayMove } from '@dnd-kit/sortable';
import { parseISO } from 'date-fns';
import { Gantt, ViewMode } from 'gantt-task-react';
import 'gantt-task-react/dist/index.css';
import { IndentDecrease, IndentIncrease, Milestone, Plus } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { v4 as uuid } from 'uuid';

import { Button } from '../ui/button';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '../ui/resizable';
import TaskGrid from './TaskGrid';
import { useProjectCalculation } from './hooks/useProjectCalculation';
import { useResourceConflict } from './hooks/useResourceConflict';
import type { ProjectTask, ResourceOption } from './types';
import { addBusinessDays, differenceInBusinessDays } from './utils/dateUtils';
import { detectDependencyCycle, isAncestorOrDescendant } from './utils/validationUtils';
import { toast } from 'sonner';

const resourceOptions: ResourceOption[] = [
  { id: 'resource-excavator-1', name: 'Excavator 1', role: 'Heavy Equipment' },
  { id: 'resource-mixer', name: 'Concrete Mixer', role: 'Heavy Equipment' },
  { id: 'resource-crew-a', name: 'Site Crew A', role: 'Civil Team' },
  { id: 'resource-crew-b', name: 'Site Crew B', role: 'Concrete Team' },
];

const createInitialTasks = (): ProjectTask[] => {
  const sitePrepStart = parseISO('2025-01-06');
  const excavationEnd = addBusinessDays(sitePrepStart, 4);
  const foundationStart = addBusinessDays(excavationEnd, 3);
  const foundationEnd = addBusinessDays(foundationStart, 6);
  const milestoneDate = addBusinessDays(foundationEnd, 1);

  const sitePreparation: ProjectTask = {
    id: 'task-site-prep',
    name: 'Site Preparation',
    start: sitePrepStart,
    end: milestoneDate,
    progress: 45,
    type: 'project',
    indentLevel: 0,
    durationDays: differenceInBusinessDays(milestoneDate, sitePrepStart) + 1,
    taskMode: 'auto',
    resourceIds: [],
    parentId: null,
  };

  const excavation: ProjectTask = {
    id: 'task-excavation',
    name: 'Excavation',
    start: sitePrepStart,
    end: excavationEnd,
    progress: 60,
    type: 'task',
    indentLevel: 1,
    durationDays: differenceInBusinessDays(excavationEnd, sitePrepStart) + 1,
    taskMode: 'manual',
    resourceIds: ['resource-excavator-1', 'resource-crew-a'],
    parentId: sitePreparation.id,
    project: sitePreparation.id,
  };

  const foundation: ProjectTask = {
    id: 'task-foundation',
    name: 'Foundation',
    start: foundationStart,
    end: foundationEnd,
    progress: 20,
    type: 'task',
    indentLevel: 1,
    durationDays: differenceInBusinessDays(foundationEnd, foundationStart) + 1,
    taskMode: 'auto',
    resourceIds: ['resource-mixer', 'resource-crew-b'],
    dependencies: [excavation.id],
    parentId: sitePreparation.id,
    project: sitePreparation.id,
  };

  const foundationMilestone: ProjectTask = {
    id: 'task-foundation-complete',
    name: 'Foundation Complete',
    start: milestoneDate,
    end: milestoneDate,
    progress: 0,
    type: 'milestone',
    indentLevel: 1,
    durationDays: 0,
    taskMode: 'manual',
    resourceIds: [],
    dependencies: [foundation.id],
    parentId: sitePreparation.id,
    project: sitePreparation.id,
  };

  return [sitePreparation, excavation, foundation, foundationMilestone];
};

const ProjectScheduler = () => {
  const initialTasksRef = useRef<ProjectTask[] | null>(null);
  if (!initialTasksRef.current) {
    initialTasksRef.current = createInitialTasks();
  }

  const [tasks, setTasks] = useState<ProjectTask[]>(initialTasksRef.current);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    initialTasksRef.current[0]?.id ?? null,
  );
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.Week);

  const {
    patchTask,
    updateTaskDuration,
    updateTaskStart,
    updateTaskFinish,
    commitStructuralUpdate,
  } = useProjectCalculation(tasks, setTasks);
  const { conflictsByTaskId } = useResourceConflict(tasks, resourceOptions);

  const selectedTask = tasks.find((task) => task.id === selectedTaskId) ?? null;

  const rowNumberLookup = useMemo(() => {
    const lookup: Record<string, number> = {};
    tasks.forEach((task, index) => {
      lookup[task.id] = index + 1;
    });
    return lookup;
  }, [tasks]);

  const handleTaskNameChange = useCallback(
    (taskId: string, value: string) => {
      patchTask(taskId, { name: value });
    },
    [patchTask],
  );

  const handleDurationChange = useCallback(
    (taskId: string, value: number) => {
      updateTaskDuration(taskId, value);
    },
    [updateTaskDuration],
  );

  const handleStartDateChange = useCallback(
    (taskId: string, value: Date) => {
      updateTaskStart(taskId, value);
    },
    [updateTaskStart],
  );

  const handleEndDateChange = useCallback(
    (taskId: string, value: Date) => {
      updateTaskFinish(taskId, value);
    },
    [updateTaskFinish],
  );

  const handleDependenciesChange = useCallback(
    (taskId: string, dependencyTokens: string[]) => {
      const dependencies: string[] = [];

      dependencyTokens.forEach((token) => {
        if (!token) {
          return;
        }
        const numericValue = Number(token);
        let targetId: string | null = null;

        if (!Number.isNaN(numericValue) && tasks[numericValue - 1]) {
          targetId = tasks[numericValue - 1].id;
        } else {
          const matchingTask = tasks.find((task) => task.id === token);
          if (matchingTask) {
            targetId = matchingTask.id;
          }
        }

        if (targetId && targetId !== taskId && !dependencies.includes(targetId)) {
          if (isAncestorOrDescendant(tasks, taskId, targetId)) {
            toast.error('Invalid dependency', {
              description: 'Cannot create dependency between a task and its parent/child.'
            });
          } else if (detectDependencyCycle(tasks, taskId, targetId)) {
            toast.error('Circular dependency detected!', {
              description: `Adding dependency to task #${rowNumberLookup[targetId] ?? targetId} creates a loop.`
            });
          } else {
            dependencies.push(targetId);
          }
        }
      });

      patchTask(taskId, { dependencies });
    },
    [patchTask, tasks],
  );

  const handleResourceChange = useCallback(
    (taskId: string, resourceIds: string[]) => {
      patchTask(taskId, { resourceIds });
    },
    [patchTask],
  );

  const handleProgressChange = useCallback(
    (taskId: string, value: number) => {
      const nextValue = Math.min(100, Math.max(0, Number.isNaN(value) ? 0 : value));
      patchTask(taskId, { progress: nextValue });
    },
    [patchTask],
  );

  const handleReorder = useCallback(
    (activeId: string, overId: string | null) => {
      if (!overId || activeId === overId) {
        return;
      }

      commitStructuralUpdate((draft) => {
        const oldIndex = draft.findIndex((task) => task.id === activeId);
        const newIndex = draft.findIndex((task) => task.id === overId);
        if (oldIndex === -1 || newIndex === -1) {
          return draft;
        }
        return arrayMove(draft, oldIndex, newIndex);
      });
    },
    [commitStructuralUpdate],
  );

  const handleDeleteTask = useCallback((taskId: string) => {
    commitStructuralUpdate((draft) => {
      const index = draft.findIndex(t => t.id === taskId);
      if (index === -1) return draft;

      // Also remove any dependencies pointing to this task
      const next = draft.filter(t => t.id !== taskId).map(t => {
        if (t.dependencies?.includes(taskId)) {
          return {
            ...t,
            dependencies: t.dependencies.filter(d => d !== taskId)
          };
        }
        return t;
      });

      return next;
    });

    if (selectedTaskId === taskId) {
      setSelectedTaskId(null);
    }
  }, [commitStructuralUpdate, selectedTaskId]);

  const handleModeChange = useCallback((taskId: string, mode: 'auto' | 'manual') => {
    patchTask(taskId, { taskMode: mode });
  }, [patchTask]);

  const handleAddRow = useCallback(
    (type: 'task' | 'milestone') => {
      const id = `task-${uuid()}`;
      const reference = selectedTask ?? tasks[tasks.length - 1];
      const baseStart = reference ? addBusinessDays(reference.end, type === 'milestone' ? 0 : 1) : new Date();
      const duration = type === 'milestone' ? 0 : 5;
      const inheritsSummary = reference?.type === 'project';
      const indentLevel = inheritsSummary
        ? (reference?.indentLevel ?? 0) + 1
        : reference?.indentLevel ?? 0;
      const parentId = inheritsSummary
        ? reference?.id ?? null
        : reference?.parentId ?? reference?.project ?? null;
      const newTask: ProjectTask = {
        id,
        name: type === 'milestone' ? 'New Milestone' : 'New Task',
        type,
        start: baseStart,
        end: type === 'milestone' ? baseStart : addBusinessDays(baseStart, duration - 1),
        progress: 0,
        indentLevel,
        project: parentId ?? undefined,
        parentId,
        durationDays: duration,
        taskMode: 'manual',
        resourceIds: [],
        dependencies: reference && reference.type !== 'project' ? [reference.id] : [],
      };

      commitStructuralUpdate((draft) => {
        const next = [...draft];
        const targetIndex = selectedTaskId ? draft.findIndex((task) => task.id === selectedTaskId) : -1;
        const insertIndex = targetIndex >= 0 ? targetIndex + 1 : next.length;
        next.splice(insertIndex, 0, newTask);
        return next;
      });

      setSelectedTaskId(id);
    },
    [commitStructuralUpdate, selectedTask, selectedTaskId, tasks],
  );

  const handleIndent = useCallback(() => {
    if (!selectedTaskId) {
      return;
    }

    commitStructuralUpdate((draft) => {
      const index = draft.findIndex((task) => task.id === selectedTaskId);
      if (index <= 0) {
        return draft;
      }
      const current = draft[index];
      const potentialParent = [...draft.slice(0, index)].reverse().find((task) => task.indentLevel <= current.indentLevel);
      if (!potentialParent) {
        return draft;
      }

      const nextIndent = Math.min(potentialParent.indentLevel + 1, 5);
      const next = [...draft];
      next[index] = {
        ...current,
        indentLevel: nextIndent,
        parentId: potentialParent.id,
        project: potentialParent.id,
      };
      return next;
    });
  }, [commitStructuralUpdate, selectedTaskId]);

  const handleOutdent = useCallback(() => {
    if (!selectedTaskId) {
      return;
    }

    commitStructuralUpdate((draft) => {
      const index = draft.findIndex((task) => task.id === selectedTaskId);
      if (index === -1) {
        return draft;
      }
      const current = draft[index];
      if (current.indentLevel === 0) {
        return draft;
      }

      const newIndent = current.indentLevel - 1;
      let parentId: string | null = null;
      if (newIndent > 0) {
        const ancestor = [...draft.slice(0, index)].reverse().find((task) => task.indentLevel === newIndent - 1);
        parentId = ancestor?.id ?? null;
      }
      const next = [...draft];
      next[index] = {
        ...current,
        indentLevel: newIndent,
        parentId,
        project: parentId ?? undefined,
      };
      return next;
    });
  }, [commitStructuralUpdate, selectedTaskId]);

  const columnWidth = useMemo(() => {
    if (viewMode === ViewMode.Month) return 200;
    if (viewMode === ViewMode.Week) return 120;
    return 60;
  }, [viewMode]);

  return (
    <div className="min-h-screen bg-slate-50/60 p-4 sm:p-6">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-white/80 p-5 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-500">Project Management</p>
            <h1 className="text-2xl font-semibold text-slate-900">Project Scheduler</h1>
            <p className="text-sm text-muted-foreground">
              Plan, sequence and balance resources with a familiar grid + Gantt layout.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" className="gap-2" onClick={() => handleAddRow('task')}>
              <Plus className="h-4 w-4" />
              Add Task
            </Button>
            <Button variant="ghost" size="sm" className="gap-2" onClick={() => handleAddRow('milestone')}>
              <Milestone className="h-4 w-4" />
              Add Milestone
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={handleIndent}
              disabled={!selectedTaskId}
            >
              <IndentIncrease className="h-4 w-4" />
              Indent
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={handleOutdent}
              disabled={!selectedTaskId}
            >
              <IndentDecrease className="h-4 w-4" />
              Outdent
            </Button>
          </div>
        </div>

        <ResizablePanelGroup
          direction="horizontal"
          className="min-h-[640px] rounded-2xl border bg-white shadow-sm"
        >
          <ResizablePanel defaultSize={42} minSize={30} className="flex flex-col gap-4 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Task Grid</p>
                <p className="text-xs text-muted-foreground">Drag rows, edit cells, manage dependencies.</p>
              </div>
              {selectedTask && (
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Selected</p>
                  <p className="font-medium text-slate-900">{selectedTask.name}</p>
                </div>
              )}
            </div>
            <TaskGrid
              tasks={tasks}
              resources={resourceOptions}
              selectedTaskId={selectedTaskId}
              onSelectTask={setSelectedTaskId}
              onTaskNameChange={handleTaskNameChange}
              onDurationChange={handleDurationChange}
              onProgressChange={handleProgressChange}
              onStartDateChange={handleStartDateChange}
              onEndDateChange={handleEndDateChange}
              onDependenciesChange={handleDependenciesChange}
              onResourceChange={handleResourceChange}
              onReorder={handleReorder}
              conflictMap={conflictsByTaskId}
              rowNumberLookup={rowNumberLookup}
              onDeleteTask={handleDeleteTask}
              onModeChange={handleModeChange}
            />
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={58} minSize={40} className="flex flex-col border-l bg-slate-50/60">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Gantt Timeline</p>
                <p className="text-xs text-muted-foreground">Adjust durations, visualize dependencies.</p>
              </div>
              <div className="flex items-center gap-2">
                {[ViewMode.Day, ViewMode.Week, ViewMode.Month].map((mode) => (
                  <Button
                    key={mode}
                    size="sm"
                    variant={viewMode === mode ? 'default' : 'ghost'}
                    onClick={() => setViewMode(mode)}
                    className="gap-1"
                  >
                    {mode}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4">
              <div className="h-full rounded-xl border bg-white p-2">
                <Gantt
                  tasks={tasks}
                  viewMode={viewMode}
                  columnWidth={columnWidth}
                  listCellWidth="0px"
                  onDateChange={(task) => {
                    patchTask(task.id, { start: task.start, end: task.end });
                    return true;
                  }}
                  onProgressChange={(task) => {
                    patchTask(task.id, { progress: task.progress });
                    return true;
                  }}
                  todayColor="#0f172a33"
                  ganttHeight={520}
                />
              </div>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
};

export default ProjectScheduler;
