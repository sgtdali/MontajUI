import { ProjectTask } from '../../components/project-scheduler/types';
import { DependencyType, SchedulingTask, DependencyEdge, ConstraintType, WorkCalendar } from './types';
import { CalendarUtils } from './calendarUtils';
import { max, min, isBefore, isAfter } from 'date-fns';

export class SchedulingEngine {
    private tasks: Map<string, SchedulingTask> = new Map();
    private edges: DependencyEdge[] = [];
    private taskMap: Map<string, ProjectTask> = new Map();
    private defaultCalendar: WorkCalendar = {
        id: 'default',
        isDefault: true,
        weekdays: [1, 2, 3, 4, 5],
        holidays: []
    };

    public run(projectTasks: ProjectTask[]): ProjectTask[] {
        // 1. Initialize
        this.initialize(projectTasks);

        // 2. Build Graph & Topological Sort
        const sortedIds = this.topologicalSort();

        // 3. Forward Pass (Early Dates)
        this.performForwardPass(sortedIds);

        // 4. Backward Pass (Late Dates & Float)
        this.performBackwardPass(sortedIds);

        // 5. Rollup Summaries (Bottom-Up)
        this.rollupSummaries();

        // 6. Export
        return this.exportTasks();
    }

    private initialize(projectTasks: ProjectTask[]) {
        this.tasks.clear();
        this.edges = [];
        this.taskMap.clear();

        projectTasks.forEach(t => {
            this.taskMap.set(t.id, t);

            // Determine Constraint (Default to ASAP if not present)
            const constraintType = t.constraintType as ConstraintType || ConstraintType.ASAP;

            const node: SchedulingTask = {
                id: t.id,
                type: t.type,
                mode: t.taskMode,
                durationDays: t.durationDays,
                start: new Date(t.start),
                end: new Date(t.end),
                parentId: t.parentId ?? t.project ?? null,
                children: [],
                constraintType,
                constraintDate: t.constraintDate ? new Date(t.constraintDate) : undefined,
                earlyStart: new Date(t.start), // Temp init
                earlyFinish: new Date(t.end),
                lateStart: new Date(t.start),
                lateFinish: new Date(t.end),
                totalFloat: 0
            };
            this.tasks.set(t.id, node);
        });

        // Build Hierarchy & Edges
        projectTasks.forEach(t => {
            const parentId = t.parentId ?? t.project ?? null;
            if (parentId && this.tasks.has(parentId)) {
                this.tasks.get(parentId)!.children.push(t.id);
            }

            if (t.dependencies) {
                t.dependencies.forEach(dep => {
                    const sourceId = dep; // Assuming simple ID for now
                    if (this.tasks.has(sourceId)) {
                        this.edges.push({
                            sourceId,
                            targetId: t.id,
                            type: DependencyType.FS, // Default to FS
                            lag: 0
                        });
                    }
                });
            }
        });
    }

    private topologicalSort(): string[] {
        const inDegree = new Map<string, number>();
        const graph = new Map<string, string[]>();

        for (const taskId of Array.from(this.tasks.keys())) {
            inDegree.set(taskId, 0);
            graph.set(taskId, []);
        }

        for (const edge of this.edges) {
            graph.get(edge.sourceId)?.push(edge.targetId);
            inDegree.set(edge.targetId, (inDegree.get(edge.targetId) || 0) + 1);
        }

        const queue: string[] = [];
        for (const [taskId, degree] of Array.from(inDegree.entries())) {
            if (degree === 0) queue.push(taskId);
        }

        const sorted: string[] = [];
        while (queue.length > 0) {
            const u = queue.shift()!;
            sorted.push(u);
            const neighbors = graph.get(u) || [];
            for (const v of neighbors) {
                inDegree.set(v, inDegree.get(v)! - 1);
                if (inDegree.get(v) === 0) queue.push(v);
            }
        }

        if (sorted.length !== this.tasks.size) {
            console.warn("Cycle detected. Returning partial sort.");
            const remaining = Array.from(this.tasks.keys()).filter(id => !sorted.includes(id));
            return [...sorted, ...remaining];
        }
        return sorted;
    }

    private performForwardPass(sortedIds: string[]) {
        let projectStart = new Date();
        if (this.tasks.size > 0) {
            const starts = Array.from(this.tasks.values()).map(t => t.start);
            projectStart = min(starts);
        }

        for (const taskId of sortedIds) {
            const task = this.tasks.get(taskId);
            if (!task || task.type === 'project') continue;

            let es = task.mode === 'manual' ? task.start : projectStart;

            if (task.constraintType === ConstraintType.MustStartOn && task.constraintDate) {
                es = task.constraintDate;
            } else if (task.constraintType === ConstraintType.StartNoEarlierThan && task.constraintDate) {
                if (isBefore(es, task.constraintDate)) es = task.constraintDate;
            }

            if (task.mode === 'auto') {
                const incoming = this.edges.filter(e => e.targetId === taskId);
                for (const edge of incoming) {
                    const pred = this.tasks.get(edge.sourceId);
                    if (!pred) continue;

                    let date: Date = es;
                    switch (edge.type) {
                        case DependencyType.FS:
                            date = CalendarUtils.addWorkingDays(pred.earlyFinish, 1 + edge.lag, this.defaultCalendar);
                            break;
                        case DependencyType.SS:
                            date = CalendarUtils.addWorkingDays(pred.earlyStart, edge.lag, this.defaultCalendar);
                            break;
                        case DependencyType.FF:
                            const ef_ff = CalendarUtils.addWorkingDays(pred.earlyFinish, edge.lag, this.defaultCalendar);
                            const dur_ff = Math.max(task.durationDays, 1);
                            date = CalendarUtils.addWorkingDays(ef_ff, -(dur_ff - 1), this.defaultCalendar);
                            break;
                        case DependencyType.SF:
                            const ef_sf = CalendarUtils.addWorkingDays(pred.earlyStart, edge.lag, this.defaultCalendar);
                            const dur_sf = Math.max(task.durationDays, 1);
                            date = CalendarUtils.addWorkingDays(ef_sf, -(dur_sf - 1), this.defaultCalendar);
                            break;
                    }
                    if (isAfter(date, es)) es = date;
                }
            }

            const duration = Math.max(task.durationDays, 1);
            const ef = CalendarUtils.addWorkingDays(es, duration - 1, this.defaultCalendar);

            if (task.constraintType === ConstraintType.MustFinishOn && task.constraintDate) {
                task.earlyFinish = task.constraintDate;
                task.earlyStart = CalendarUtils.addWorkingDays(task.earlyFinish, -(duration - 1), this.defaultCalendar);
            } else {
                task.earlyStart = es;
                task.earlyFinish = ef;
            }

            task.start = task.earlyStart;
            task.end = task.earlyFinish;
        }
    }

    private performBackwardPass(sortedIds: string[]) {
        const finishes = Array.from(this.tasks.values())
            .filter(t => t.type !== 'project')
            .map(t => t.earlyFinish);

        if (finishes.length === 0) return;
        const projectFinish = max(finishes);

        const reverseIds = [...sortedIds].reverse();

        for (const taskId of reverseIds) {
            const task = this.tasks.get(taskId);
            if (!task || task.type === 'project') continue;

            const outgoing = this.edges.filter(e => e.sourceId === taskId);

            let lf = projectFinish;

            if (outgoing.length > 0) {
                const potentialLFs: Date[] = [];
                for (const edge of outgoing) {
                    const succ = this.tasks.get(edge.targetId);
                    if (!succ) continue;

                    let date = lf;
                    switch (edge.type) {
                        case DependencyType.FS:
                            date = CalendarUtils.addWorkingDays(succ.lateStart, -(1 + edge.lag), this.defaultCalendar);
                            break;
                        case DependencyType.SS:
                            const ls_ss = CalendarUtils.addWorkingDays(succ.lateStart, -edge.lag, this.defaultCalendar);
                            date = CalendarUtils.addWorkingDays(ls_ss, Math.max(task.durationDays, 1) - 1, this.defaultCalendar);
                            break;
                    }
                    potentialLFs.push(date);
                }
                if (potentialLFs.length > 0) {
                    lf = min(potentialLFs);
                }
            }

            if (task.constraintType === ConstraintType.FinishNoLaterThan && task.constraintDate) {
                if (isAfter(lf, task.constraintDate)) lf = task.constraintDate;
            }

            const duration = Math.max(task.durationDays, 1);
            const ls = CalendarUtils.addWorkingDays(lf, -(duration - 1), this.defaultCalendar);

            task.lateFinish = lf;
            task.lateStart = ls;

            task.totalFloat = CalendarUtils.differenceInWorkingDays(task.lateStart, task.earlyStart, this.defaultCalendar);
        }
    }

    private rollupSummaries() {
        const sortedByDepth = Array.from(this.tasks.values()).sort((a, b) => {
            const depthA = this.getDepth(a.id);
            const depthB = this.getDepth(b.id);
            return depthB - depthA;
        });

        for (const task of sortedByDepth) {
            if (task.type !== 'project') continue;

            const children = task.children.map(id => this.tasks.get(id)).filter(t => t !== undefined) as SchedulingTask[];

            if (children.length > 0) {
                const minStart = children.reduce((min, c) => isBefore(c.start, min) ? c.start : min, children[0].start);
                const maxEnd = children.reduce((max, c) => isAfter(c.end, max) ? c.end : max, children[0].end);

                task.start = minStart;
                task.end = maxEnd;
                task.earlyStart = minStart;
                task.earlyFinish = maxEnd;
                task.durationDays = CalendarUtils.differenceInWorkingDays(maxEnd, minStart, this.defaultCalendar) + 1;
            }
        }
    }

    private getDepth(taskId: string): number {
        let depth = 0;
        let current = this.tasks.get(taskId);
        while (current && current.parentId) {
            depth++;
            current = this.tasks.get(current.parentId);
        }
        return depth;
    }

    private exportTasks(): ProjectTask[] {
        return Array.from(this.tasks.values()).map(t => {
            const original = this.taskMap.get(t.id)!;
            return {
                ...original,
                start: t.start,
                end: t.end,
                durationDays: t.durationDays,
                constraintType: t.constraintType,
                constraintDate: t.constraintDate,
                earlyStart: t.earlyStart,
                earlyFinish: t.earlyFinish,
                lateStart: t.lateStart,
                lateFinish: t.lateFinish,
                totalFloat: t.totalFloat
            };
        });
    }
}
