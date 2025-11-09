import apiClient from '../apiConfig';
import type {
  CreatePlanningAssignmentRequest,
  CreatePlanningLinkRequest,
  CreatePlanningProjectRequest,
  CreatePlanningTaskRequest,
  PlanningProject,
  PlanningTask,
  PlanningTaskAssignment,
  PlanningTaskLink,
  UpdatePlanningProjectRequest,
  UpdatePlanningTaskRequest,
} from '../types/planning';

export const fetchPlanningProjects = async (): Promise<PlanningProject[]> => {
  const response = await apiClient.get<PlanningProject[]>('/api/planning/projects');
  return response.data;
};

export const createPlanningProject = async (payload: CreatePlanningProjectRequest) => {
  const response = await apiClient.post<PlanningProject>('/api/planning/projects', payload);
  return response.data;
};

export const updatePlanningProject = async (
  projectId: number,
  payload: UpdatePlanningProjectRequest,
) => {
  await apiClient.put(`/api/planning/projects/${projectId}`, payload);
};

export const deletePlanningProject = async (projectId: number) => {
  await apiClient.delete(`/api/planning/projects/${projectId}`);
};

export const fetchPlanningTasks = async (projectId: number): Promise<PlanningTask[]> => {
  const response = await apiClient.get<PlanningTask[]>(`/api/planning/projects/${projectId}/tasks`);
  return response.data;
};

export const createPlanningTask = async (
  projectId: number,
  payload: CreatePlanningTaskRequest,
) => {
  const response = await apiClient.post<PlanningTask>(
    `/api/planning/projects/${projectId}/tasks`,
    payload,
  );
  return response.data;
};

export const updatePlanningTask = async (
  taskId: number,
  payload: UpdatePlanningTaskRequest,
) => {
  const response = await apiClient.put<PlanningTask>(`/api/planning/tasks/${taskId}`, payload);
  return response.data;
};

export const deletePlanningTask = async (taskId: number) => {
  await apiClient.delete(`/api/planning/tasks/${taskId}`);
};

export const fetchPlanningLinks = async (projectId: number): Promise<PlanningTaskLink[]> => {
  const response = await apiClient.get<PlanningTaskLink[]>(
    `/api/planning/projects/${projectId}/links`,
  );
  return response.data;
};

export const createPlanningLink = async (
  projectId: number,
  payload: CreatePlanningLinkRequest,
) => {
  const response = await apiClient.post<PlanningTaskLink>(
    `/api/planning/projects/${projectId}/links`,
    payload,
  );
  return response.data;
};

export const deletePlanningLink = async (linkId: number) => {
  await apiClient.delete(`/api/planning/links/${linkId}`);
};

export const fetchPlanningAssignments = async (
  taskId: number,
): Promise<PlanningTaskAssignment[]> => {
  const response = await apiClient.get<PlanningTaskAssignment[]>(
    `/api/planning/tasks/${taskId}/assignments`,
  );
  return response.data;
};

export const createPlanningAssignment = async (
  taskId: number,
  payload: CreatePlanningAssignmentRequest,
) => {
  const response = await apiClient.post<PlanningTaskAssignment>(
    `/api/planning/tasks/${taskId}/assignments`,
    payload,
  );
  return response.data;
};

export const deletePlanningAssignment = async (assignmentId: number) => {
  await apiClient.delete(`/api/planning/assignments/${assignmentId}`);
};

export const recalculatePlanningSchedule = async (projectId: number): Promise<PlanningTask[]> => {
  const response = await apiClient.post<PlanningTask[]>(
    `/api/planning/projects/${projectId}/recalculate`,
  );
  return response.data;
};
