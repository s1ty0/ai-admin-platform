import api from '../utils/request';

export interface LoginParams {
  username: string;
  password: string;
}

export interface LoginResult {
  token: string;
  userInfo: {
    id: number;
    username: string;
    role: string;
    email: string;
    permissions: string[];
  };
}

export const login = (params: LoginParams): Promise<LoginResult> => {
  return api.post('/auth/login', params);
};

export const getProfile = () => {
  return api.get('/auth/profile');
};
