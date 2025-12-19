import { bridge } from './bridge';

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
  return bridge.fetchPeopleCapacity(startDate, endDate);
};

export const fetchMachineReservations = async (machineName?: string) => {
  return bridge.fetchMachineReservations(machineName);
};

export const calculateScenario = async (payload: ScenarioRequest) => {
  return bridge.calculateScenario(payload);
};

export const fetchSiteLogs = async (params: { project?: string; location?: string; startDate?: string; endDate?: string }) => {
  return bridge.getSiteLogs(params);
};

export const createSiteLog = async (payload: SiteLogRequest) => {
  return bridge.createSiteLog(payload as unknown as Record<string, unknown>);
};

export const fetchIssues = async (params: { project?: string; status?: IssueStatus; responsible?: string }) => {
  return bridge.getIssues(params);
};

export const createIssue = async (payload: IssueRequest) => {
  return bridge.createIssue(payload as unknown as Record<string, unknown>);
};

export const fetchManagementOverview = async () => {
  return bridge.getManagementOverview();
};
