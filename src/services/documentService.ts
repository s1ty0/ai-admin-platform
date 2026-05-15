import api from '../utils/request';

export interface DocumentQuery {
  page: number;
  pageSize: number;
  category?: string;
}

export interface DocumentItem {
  id: number;
  title: string;
  content: string;
  category: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentListResult {
  list: DocumentItem[];
  total: number;
  page: number;
  pageSize: number;
}

export const fetchDocumentList = (params: DocumentQuery): Promise<DocumentListResult> => {
  return api.get('/documents', { params });
};

export const getDocument = (id: number): Promise<DocumentItem> => {
  return api.get(`/documents/${id}`);
};

export const createDocument = (data: Partial<DocumentItem>): Promise<{ id: number }> => {
  return api.post('/documents', data);
};

export const updateDocument = (id: number, data: Partial<DocumentItem>): Promise<void> => {
  return api.put(`/documents/${id}`, data);
};

export const deleteDocument = (id: number): Promise<void> => {
  return api.delete(`/documents/${id}`);
};
