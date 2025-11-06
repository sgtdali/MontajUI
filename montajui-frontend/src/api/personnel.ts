import apiClient from '../apiConfig';
import type {
  DailyStatusPayload,
  DailyStatusBulkPayload,
  DailyStatusQuery,
  DailyStatusRecord,
  DepartmentCapacityPoint,
  DepartmentLeaveBreakdown,
  MonthlyTrendPoint,
  PersonnelDetail,
  PersonnelListQuery,
  PersonnelReportOverview,
  PersonnelReportQuery,
  PersonnelSummary,
  PersonnelSummaryMetrics,
  PersonnelRequestPayload,
  ProjectAssignmentAggregate,
} from '../types/personnel';

const buildQueryString = (params: Record<string, unknown>) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== undefined && item !== null) {
          searchParams.append(key, String(item));
        }
      });
      return;
    }
    searchParams.append(key, String(value));
  });

  const query = searchParams.toString();
  return query.length > 0 ? `?${query}` : '';
};

export const fetchPersonnelList = async (query: PersonnelListQuery = {}) => {
  const response = await apiClient.get<PersonnelSummary[]>(
    `/api/personnel${buildQueryString(query as Record<string, unknown>)}`,
  );
  return response.data;
};

export const fetchPersonnelDetail = async (personnelId: number) => {
  const response = await apiClient.get<PersonnelDetail>(`/api/personnel/${personnelId}`);
  return response.data;
};

export const createPersonnel = async (payload: PersonnelRequestPayload) => {
  const response = await apiClient.post<PersonnelDetail>('/api/personnel', payload);
  return response.data;
};

export const bulkCreatePersonnel = async (payloads: PersonnelRequestPayload[]) => {
  const response = await apiClient.post<PersonnelDetail[]>('/api/personnel/bulk', payloads);
  return response.data;
};

export const updatePersonnel = async (personnelId: number, payload: PersonnelRequestPayload) => {
  await apiClient.put(`/api/personnel/${personnelId}`, payload);
};

export const deletePersonnel = async (personnelId: number) => {
  await apiClient.delete(`/api/personnel/${personnelId}`);
};

export const fetchDailyStatuses = async (query: DailyStatusQuery = {}) => {
  const response = await apiClient.get<DailyStatusRecord[]>(
    `/api/personnel/statuses${buildQueryString(query as Record<string, unknown>)}`,
  );
  return response.data;
};

export const bulkUpsertDailyStatuses = async (payload: DailyStatusBulkPayload) => {
  const response = await apiClient.post<DailyStatusRecord[]>(
    '/api/personnel/statuses/bulk',
    payload,
  );
  return response.data;
};

export const createDailyStatus = async (payload: DailyStatusPayload) => {
  const response = await apiClient.post<DailyStatusRecord>('/api/personnel/statuses', payload);
  return response.data;
};

export const updateDailyStatus = async (dailyStatusId: number, payload: DailyStatusPayload) => {
  await apiClient.put(`/api/personnel/statuses/${dailyStatusId}`, payload);
};

export const deleteDailyStatus = async (dailyStatusId: number) => {
  await apiClient.delete(`/api/personnel/statuses/${dailyStatusId}`);
};

export const fetchPersonnelReportOverview = async (query: PersonnelReportQuery = {}) => {
  const response = await apiClient.get<PersonnelReportOverview>(
    `/api/personnel/reports/overview${buildQueryString(query as Record<string, unknown>)}`,
  );
  return response.data;
};

export type {
  PersonnelSummary,
  PersonnelDetail,
  PersonnelSummaryMetrics,
  DailyStatusRecord,
  DepartmentLeaveBreakdown,
  ProjectAssignmentAggregate,
  MonthlyTrendPoint,
  DepartmentCapacityPoint,
};
