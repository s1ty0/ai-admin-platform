import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 30 秒内不重新请求（避免频繁切换页面重复请求）
      staleTime: 30 * 1000,
      // 缓存 5 分钟
      gcTime: 5 * 60 * 1000,
      // 窗口聚焦时不自动刷新（避免干扰用户操作）
      refetchOnWindowFocus: false,
      // 失败重试 1 次
      retry: 1,
    },
    mutations: {
      // mutation 失败不重试
      retry: false,
    },
  },
});
