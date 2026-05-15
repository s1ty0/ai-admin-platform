import axios from 'axios';
import { useUserStore } from '../stores/userStore';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = useUserStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => {
    const { data } = response;
    if (data.code === 200) {
      return data.data;
    }
    return Promise.reject(new Error(data.message || '请求失败'));
  },
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      if (status === 401) {
        useUserStore.getState().logout();
        window.location.href = '/login';
        return Promise.reject(new Error('登录已过期，请重新登录'));
      }
      return Promise.reject(new Error(data?.message || `请求错误 ${status}`));
    }
    return Promise.reject(new Error('网络错误，请检查网络连接'));
  }
);

export default api;
