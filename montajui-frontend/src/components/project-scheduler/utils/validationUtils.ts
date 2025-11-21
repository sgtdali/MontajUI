import { ProjectTask } from '../types';

export const detectDependencyCycle = (
    tasks: ProjectTask[],
    sourceId: string,
    targetId: string
): boolean => {
    // If we are making 'sourceId' depend on 'targetId',
    // we need to check if 'targetId' already depends on 'sourceId' (directly or indirectly).

    const visited = new Set<string>();
    const stack = [targetId];

    while (stack.length > 0) {
        const currentId = stack.pop()!;

        if (currentId === sourceId) {
            return true; // Cycle detected
        }

        if (visited.has(currentId)) {
            continue;
        }
        visited.add(currentId);

        const currentTask = tasks.find(t => t.id === currentId);
        if (currentTask && currentTask.dependencies) {
            // Add all dependencies of the current task to the stack
            currentTask.dependencies.forEach(depId => {
                stack.push(depId);
            });
        }
    }

    return false;
};

export const isAncestorOrDescendant = (
    tasks: ProjectTask[],
    sourceId: string,
    targetId: string,
): boolean => {
    const taskMap = new Map(tasks.map((t) => [t.id, t]));
    const source = taskMap.get(sourceId);
    const target = taskMap.get(targetId);

    if (!source || !target) return false;

    // Check if target is ancestor of source
    let current = source;
    while (current.parentId || current.project) {
        const parentId = current.parentId ?? current.project;
        if (parentId === targetId) return true;
        current = taskMap.get(parentId!)!;
        if (!current) break;
    }

    // Check if source is ancestor of target
    current = target;
    while (current.parentId || current.project) {
        const parentId = current.parentId ?? current.project;
        if (parentId === sourceId) return true;
        current = taskMap.get(parentId!)!;
        if (!current) break;
    }

    return false;
};
