import { areIntervalsOverlapping } from 'date-fns';
import { useEffect, useMemo, useRef } from 'react';
import { toast } from 'sonner';

import type { ProjectTask, ResourceConflictMap, ResourceOption } from '../types';

type ResourceConflict = {
  resourceId: string;
  resourceName: string;
  taskIds: [string, string];
  taskNames: [string, string];
};

export const useResourceConflict = (
  tasks: ProjectTask[],
  resources: ResourceOption[],
) => {
  const resourceLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    resources.forEach((resource) => {
      map.set(resource.id, resource.name);
    });
    return map;
  }, [resources]);

  const conflicts = useMemo<ResourceConflict[]>(() => {
    const assignments = new Map<string, ProjectTask[]>();

    tasks.forEach((task) => {
      if (task.type === 'project' || task.resourceIds.length === 0) {
        return;
      }

      task.resourceIds.forEach((resourceId) => {
        const bucket = assignments.get(resourceId) ?? [];
        bucket.push(task);
        assignments.set(resourceId, bucket);
      });
    });

    const detected: ResourceConflict[] = [];

    assignments.forEach((taskList, resourceId) => {
      const ordered = [...taskList].sort((a, b) => a.start.getTime() - b.start.getTime());

      for (let index = 0; index < ordered.length; index += 1) {
        for (let compareIndex = index + 1; compareIndex < ordered.length; compareIndex += 1) {
          const first = ordered[index];
          const second = ordered[compareIndex];

          const overlap = areIntervalsOverlapping(
            { start: first.start, end: first.end },
            { start: second.start, end: second.end },
            { inclusive: true },
          );

          if (overlap) {
            detected.push({
              resourceId,
              resourceName: resourceLabelMap.get(resourceId) ?? resourceId,
              taskIds: [first.id, second.id],
              taskNames: [first.name, second.name],
            });
          }
        }
      }
    });

    return detected;
  }, [resourceLabelMap, tasks]);

  const conflictsByTaskId = useMemo<ResourceConflictMap>(() => {
    const map: ResourceConflictMap = {};

    conflicts.forEach((conflict) => {
      conflict.taskIds.forEach((taskId) => {
        const list = map[taskId] ?? [];
        if (!list.includes(conflict.resourceName)) {
          list.push(conflict.resourceName);
        }
        map[taskId] = list;
      });
    });

    return map;
  }, [conflicts]);

  const previousKeysRef = useRef(new Set<string>());

  useEffect(() => {
    const nextKeys = new Set<string>();

    conflicts.forEach((conflict) => {
      const key = `${conflict.resourceId}:${conflict.taskIds.slice().sort().join('-')}`;
      nextKeys.add(key);

      if (!previousKeysRef.current.has(key)) {
        toast.warning(`${conflict.resourceName} is over-allocated`, {
          description: `${conflict.taskNames[0]} overlaps with ${conflict.taskNames[1]}`,
        });
      }
    });

    previousKeysRef.current = nextKeys;
  }, [conflicts]);

  return {
    conflictsByTaskId,
  };
};
