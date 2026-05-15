import api from '../utils/request';

export interface UserQuery {
  page: number;
  pageSize: number;
  username?: string;
  status?: string;
  role?: string;
}

export interface UserItem {
  id: number;
  username: string;
  email: string;
  role: string;
  status: string;
  created_at: string;
}

export interface UserListResult {
  list: UserItem[];
  total: number;
  page: number;
  pageSize: number;
}

export const fetchUserList = (params: UserQuery): Promise<UserListResult> => {
  return api.get('/users', { params });
};

export const getUser = (id: number): Promise<UserItem> => {
  return api.get(`/users/${id}`);
};

export const createUser = (data: Partial<UserItem> & { password?: string }): Promise<{ id: number }> => {
  return api.post('/users', data);
};

export const updateUser = (id: number, data: Partial<UserItem>): Promise<void> => {
  return api.put(`/users/${id}`, data);
};

export const deleteUser = (id: number): Promise<void> => {
  return api.delete(`/users/${id}`);
};
