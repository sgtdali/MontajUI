import apiClient from '../apiConfig';

export type PersonCapacityDay = {
  date: string;
  projectName: string | null;
  load: number;
};

export type PersonCapacityRow = {
  personnelId: number;
  personName: string;
  department?: string | null;
  days: PersonCapacityDay[];
};

export type MachineReservation = {
  machineReservationId: number;
  machineName: string;
  projectName: string;
  location?: string | null;
  startDate: string;
  endDate: string;
};

export type ScenarioRequest = {
  projectName: string;
  shiftDays: number;
};

export type ScenarioResult = {
  projectName: string;
  shiftDays: number;
  impactedPeople: number;
  impactedMachines: number;
  overloadDays: number;
};

export type SiteLog = {
  siteLogId: number;
  date: string;
  projectName: string;
  location?: string | null;
  siteManager?: string | null;
  summary: string;
  hasCriticalIssues: boolean;
};

export type SiteLogRequest = {
  date: string;
  projectName: string;
  location?: string | null;
  siteManager?: string | null;
  summary: string;
  hasCriticalIssues: boolean;
};

export type IssueStatus = 'Open' | 'InProgress' | 'Closed';

export type Issue = {
  issueId: number;
  projectName: string;
  category: string;
  title: string;
  description: string;
  responsible: string;
  status: IssueStatus;
  dueDate: string;
};

export type IssueRequest = {
  projectName: string;
  category: string;
  title: string;
  description: string;
  responsible: string;
  status: IssueStatus;
  dueDate: string;
};

export type SummaryMetric = {
  label: string;
  value: string;
};

export type ProjectPeople = {
  project: string;
  people: number;
};

export type IssueBreakdown = {
  status: string;
  count: number;
};

export type ProjectKpi = {
  projectName: string;
  peopleCount: number;
  machinesCount: number;
  openIssues: number;
};

export type CriticalLog = {
  siteLogId: number;
  projectName: string;
  location?: string | null;
  summary: string;
  date: string;
};

export type ManagementOverview = {
  metrics: SummaryMetric[];
  peoplePerProject: ProjectPeople[];
  issueBreakdown: IssueBreakdown[];
  topProjects: ProjectKpi[];
  criticalLogs: CriticalLog[];
};

export const fetchPeopleCapacity = async (startDate?: string, endDate?: string) => {
  const response = await apiClient.get<PersonCapacityRow[]>('/api/capacity/people', {
    params: {
      startDate,
      endDate,
    },
  });
  return response.data;
};

export const fetchMachineReservations = async (machineName?: string) => {
  const response = await apiClient.get<MachineReservation[]>('/api/capacity/machines', {
    params: {
      machineName,
    },
  });
  return response.data;
};

export const calculateScenario = async (payload: ScenarioRequest) => {
  const response = await apiClient.post<ScenarioResult>('/api/capacity/scenario', payload);
  return response.data;
};

export const fetchSiteLogs = async (params: { project?: string; location?: string; startDate?: string; endDate?: string }) => {
  const response = await apiClient.get<SiteLog[]>('/api/site-logs', {
    params,
  });
  return response.data;
};

export const createSiteLog = async (payload: SiteLogRequest) => {
  const response = await apiClient.post<SiteLog>('/api/site-logs', payload);
  return response.data;
};

export const fetchIssues = async (params: { project?: string; status?: IssueStatus; responsible?: string }) => {
  const response = await apiClient.get<Issue[]>('/api/issues', {
    params,
  });
  return response.data;
};

export const createIssue = async (payload: IssueRequest) => {
  const response = await apiClient.post<Issue>('/api/issues', payload);
  return response.data;
};

export const fetchManagementOverview = async () => {
  const response = await apiClient.get<ManagementOverview>('/api/reports/management');
  return response.data;
};
