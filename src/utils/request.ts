import axios from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';
import { useUserStore } from '../stores/userStore';
import { performanceMonitor } from './performance';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器 — 注入 token + 记录开始时间
api.interceptors.request.use(
  (config) => {
    const token = useUserStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // 记录请求开始时间
    (config as InternalAxiosRequestConfig & { _startTime: number })._startTime = Date.now();
    return config;
  },
  (error) => Promise.reject(error)
);

// 响应拦截器 — 统一处理 + 性能监控
api.interceptors.response.use(
  (response) => {
    // 记录 API 耗时
    const startTime = (response.config as InternalAxiosRequestConfig & { _startTime?: number })._startTime;
    if (startTime) {
      performanceMonitor.recordApiCall({
        url: response.config.url || '',
        method: (response.config.method || 'get').toUpperCase(),
        duration: Date.now() - startTime,
        status: response.status,
        timestamp: Date.now(),
      });
    }

    const { data } = response;
    if (data.code === 200) {
      return data.data;
    }
    return Promise.reject(new Error(data.message || '请求失败'));
  },
  (error) => {
    // 记录失败请求耗时
    if (error.config) {
      const startTime = (error.config as InternalAxiosRequestConfig & { _startTime?: number })._startTime;
      if (startTime) {
        performanceMonitor.recordApiCall({
          url: error.config.url || '',
          method: (error.config.method || 'get').toUpperCase(),
          duration: Date.now() - startTime,
          status: error.response?.status || 0,
          timestamp: Date.now(),
        });
      }
    }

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
