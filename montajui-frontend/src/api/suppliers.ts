import apiClient from '../apiConfig';

export type Supplier = {
  supplierId: number;
  name: string;
  contactName?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
  isActive: boolean;
};

export type SupplierRequest = {
  name: string;
  contactName?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
  isActive?: boolean;
};

export const fetchSuppliers = async (includeInactive = false) => {
  const response = await apiClient.get<Supplier[]>('/api/suppliers', {
    params: { includeInactive },
  });
  return response.data;
};

export const createSupplier = async (payload: SupplierRequest) => {
  const response = await apiClient.post<Supplier>('/api/suppliers', payload);
  return response.data;
};

export const updateSupplier = async (supplierId: number, payload: SupplierRequest) => {
  await apiClient.put(`/api/suppliers/${supplierId}`, payload);
};

export const deleteSupplier = async (supplierId: number) => {
  await apiClient.delete(`/api/suppliers/${supplierId}`);
};
