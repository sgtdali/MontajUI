import type { Task } from 'gantt-task-react';

export type TaskMode = 'manual' | 'auto';

export interface ProjectTask extends Task {
  indentLevel: number;
  taskMode: TaskMode;
  resourceIds: string[];
  durationDays: number;
  parentId?: string | null;
  note?: string;

  // Scheduling Engine Fields
  constraintType?: string; // 'ASAP', 'MSO', etc.
  constraintDate?: Date;
  earlyStart?: Date;
  earlyFinish?: Date;
  lateStart?: Date;
  lateFinish?: Date;
  totalFloat?: number;
}

export type ProjectTaskUpdate = Partial<
  Pick<
    ProjectTask,
    'name' | 'start' | 'end' | 'durationDays' | 'resourceIds' | 'dependencies' | 'taskMode' | 'progress'
  >
>;

export interface ResourceOption {
  id: string;
  name: string;
  role?: string;
  color?: string;
}

export type ResourceConflictMap = Record<string, string[]>;
