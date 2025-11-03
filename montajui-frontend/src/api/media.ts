import apiClient, { API_BASE_URL } from '../apiConfig';

export type UploadNodeImageResponse = {
  url: string;
  relativePath: string;
};

export const uploadNodeImage = async (
  file: File,
): Promise<UploadNodeImageResponse> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post<UploadNodeImageResponse>(
    '/api/media/node-image',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    },
  );

  return response.data;
};

export const resolveMediaUrl = (path: string | null | undefined): string | null => {
  if (!path) {
    return null;
  }

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const normalizedBase = API_BASE_URL.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
};
