export interface PlanningProject {
  id: number;
  code: string;
  name: string;
  startDate: string;
  isActive: boolean;
}

export interface PlanningTaskAssignment {
  id: number;
  taskId: number;
  personnelId: number;
  personnelName: string;
  role?: string | null;
  workHours?: number | null;
}

export interface PlanningTask {
  id: number;
  projectId: number;
  parentTaskId?: number | null;
  name: string;
  wbsCode?: string | null;
  durationDays: number;
  plannedStart?: string | null;
  plannedFinish?: string | null;
  actualStart?: string | null;
  actualFinish?: string | null;
  percentComplete: number;
  isSummary: boolean;
  sortOrder: number;
  isCritical: boolean;
  assignments: PlanningTaskAssignment[];
}

export interface PlanningTaskLink {
  id: number;
  projectId: number;
  predecessorTaskId: number;
  successorTaskId: number;
  linkType: string;
}

export interface CreatePlanningProjectRequest {
  code: string;
  name: string;
  startDate: string;
  isActive: boolean;
}

export interface UpdatePlanningProjectRequest {
  name: string;
  startDate: string;
  isActive: boolean;
}

export interface CreatePlanningTaskRequest {
  parentTaskId?: number | null;
  name: string;
  wbsCode?: string | null;
  durationDays: number;
  isSummary: boolean;
  sortOrder: number;
}

export interface UpdatePlanningTaskRequest {
  parentTaskId?: number | null;
  name: string;
  wbsCode?: string | null;
  durationDays: number;
  actualStart?: string | null;
  actualFinish?: string | null;
  percentComplete: number;
  isSummary: boolean;
  sortOrder: number;
}

export interface CreatePlanningLinkRequest {
  predecessorTaskId: number;
  successorTaskId: number;
  linkType?: 'FS';
}

export interface CreatePlanningAssignmentRequest {
  personnelId: number;
  role?: string | null;
  workHours?: number | null;
}
