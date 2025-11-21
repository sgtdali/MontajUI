import { addDays, differenceInCalendarDays, max } from 'date-fns';
import { useCallback } from 'react';

import type { ProjectTask, ProjectTaskUpdate } from '../types';

const clampDuration = (value: number | undefined, minimum = 1) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(minimum, Math.round(value));
  }
  return minimum;
};

const cloneTask = (task: ProjectTask): ProjectTask => ({
  ...task,
  start: new Date(task.start),
  end: new Date(task.end),
  resourceIds: [...task.resourceIds],
  dependencies: task.dependencies ? [...task.dependencies] : undefined,
});

const alignTaskTiming = (task: ProjectTask): ProjectTask => {
  if (task.type === 'milestone') {
    const start = new Date(task.start);
    return {
      ...task,
      start,
      end: new Date(start),
      durationDays: 0,
    };
  }

  if (task.type === 'project') {
    return {
      ...task,
      start: new Date(task.start),
      end: new Date(task.end),
    };
  }

  const start = new Date(task.start);
  const durationDays = clampDuration(task.durationDays, 1);
  const nextEnd = addDays(start, durationDays - 1);

  return {
    ...task,
    start,
    end: nextEnd,
    durationDays,
  };
};

const toDependencyId = (dependency: unknown): string | null => {
  if (!dependency) {
    return null;
  }
  if (typeof dependency === 'string') {
    return dependency;
  }
  if (typeof dependency === 'object' && 'sourceId' in dependency && dependency.sourceId) {
    return String(dependency.sourceId);
  }
  if (typeof dependency === 'object' && 'id' in dependency && dependency.id) {
    return String(dependency.id);
  }
  return null;
};

const normalizeSummaries = (tasks: ProjectTask[]): ProjectTask[] => {
  const childrenByParent = new Map<string, ProjectTask[]>();

  tasks.forEach((task) => {
    const parentKey = task.parentId ?? task.project ?? null;
    if (parentKey) {
      const bucket = childrenByParent.get(parentKey) ?? [];
      bucket.push(task);
      childrenByParent.set(parentKey, bucket);
    }
  });

  return tasks.map((task) => {
    const children = childrenByParent.get(task.id);

    if (children && children.length > 0) {
      const ordered = [...children].sort((a, b) => a.start.getTime() - b.start.getTime());
      const summaryStart = ordered[0].start;
      const summaryEnd = ordered.reduce(
        (latest, child) => (child.end > latest ? child.end : latest),
        ordered[0].end,
      );
      const durationDays = Math.max(differenceInCalendarDays(summaryEnd, summaryStart) + 1, 1);
      return {
        ...task,
        type: 'project',
        start: new Date(summaryStart),
        end: new Date(summaryEnd),
        durationDays,
      };
    }

    if (task.type === 'project') {
      const durationDays = Math.max(differenceInCalendarDays(task.end, task.start) + 1, 1);
      const end = addDays(new Date(task.start), durationDays - 1);
      return alignTaskTiming({
        ...task,
        type: 'task',
        durationDays,
        end,
      });
    }

    return alignTaskTiming(task);
  });
};

const recalculateAutoTasks = (tasks: ProjectTask[]): ProjectTask[] => {
  const taskMap = new Map<string, ProjectTask>();
  tasks.forEach((task) => {
    taskMap.set(task.id, alignTaskTiming(cloneTask(task)));
  });

  let hasChanges = true;
  let loopGuard = 0;

  while (hasChanges && loopGuard < 100) {
    hasChanges = false;
    loopGuard += 1;

    const entries = Array.from(taskMap.entries());
    for (let index = 0; index < entries.length; index += 1) {
      const [taskId, task] = entries[index];
      if (task.taskMode === 'manual' || !task.dependencies || task.dependencies.length === 0) {
        continue;
      }

      const predecessorEndDates = (task.dependencies ?? [])
        .map((dependency) => {
          const normalizedId = toDependencyId(dependency);
          if (!normalizedId) {
            return null;
          }
          return taskMap.get(normalizedId)?.end ?? null;
        })
        .filter((date): date is Date => Boolean(date));

      if (predecessorEndDates.length === 0) {
        continue;
      }

      const newStart = max(predecessorEndDates);
      if (differenceInCalendarDays(newStart, task.start) !== 0) {
        const durationDays = task.type === 'milestone' ? 0 : clampDuration(task.durationDays, 1);
        const newEnd =
          task.type === 'milestone' ? newStart : addDays(newStart, Math.max(durationDays, 1) - 1);

        taskMap.set(taskId, {
          ...task,
          start: newStart,
          end: newEnd,
          durationDays,
        });
        hasChanges = true;
      }
    }
  }

  return Array.from(taskMap.values());
};

export const useProjectCalculation = (
  tasks: ProjectTask[],
  setTasks: React.Dispatch<React.SetStateAction<ProjectTask[]>>,
) => {
  const recalculateSchedule = useCallback(
    (nextTasks?: ProjectTask[]) => {
      const source = nextTasks ?? tasks;
      return normalizeSummaries(recalculateAutoTasks(source));
    },
    [tasks],
  );

  const commitStructuralUpdate = useCallback(
    (updater: (draft: ProjectTask[]) => ProjectTask[]) => {
      setTasks((previous) => {
        const cloned = previous.map(cloneTask);
        const updated = updater(cloned);
        return recalculateSchedule(updated);
      });
    },
    [recalculateSchedule, setTasks],
  );

  const patchTask = useCallback(
    (taskId: string, updates: ProjectTaskUpdate) => {
      commitStructuralUpdate((draft) =>
        draft.map((task) => {
          if (task.id !== taskId) {
            return task;
          }

          const next: ProjectTask = {
            ...task,
            ...updates,
          };

          if (updates.start) {
            next.start = new Date(updates.start);
          }
          if (updates.end) {
            next.end = new Date(updates.end);
          }
          if (updates.resourceIds) {
            next.resourceIds = [...updates.resourceIds];
          }
          if (updates.dependencies) {
            next.dependencies = [...updates.dependencies];
          }
          if (typeof updates.durationDays !== 'undefined') {
            const minimum = task.type === 'milestone' ? 0 : 1;
            next.durationDays = clampDuration(updates.durationDays, minimum);
          }

          return alignTaskTiming(next);
        }),
      );
    },
    [commitStructuralUpdate],
  );

  const updateTaskDuration = useCallback(
    (taskId: string, duration: number) => {
      patchTask(taskId, { durationDays: duration });
    },
    [patchTask],
  );

  const updateTaskStart = useCallback(
    (taskId: string, start: Date) => {
      patchTask(taskId, { start });
    },
    [patchTask],
  );

  const updateTaskFinish = useCallback(
    (taskId: string, finish: Date) => {
      commitStructuralUpdate((draft) =>
        draft.map((task) => {
          if (task.id !== taskId) {
            return task;
          }

          if (task.type === 'milestone') {
            return {
              ...task,
              start: finish,
              end: finish,
              durationDays: 0,
            };
          }

          const durationDays = Math.max(differenceInCalendarDays(finish, task.start) + 1, 1);
          return alignTaskTiming({
            ...task,
            end: finish,
            durationDays,
          });
        }),
      );
    },
    [commitStructuralUpdate],
  );

  return {
    patchTask,
    updateTaskDuration,
    updateTaskStart,
    updateTaskFinish,
    commitStructuralUpdate,
    recalculateSchedule,
  };
};
