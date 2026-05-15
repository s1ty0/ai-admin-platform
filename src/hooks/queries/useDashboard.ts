import { useQuery } from '@tanstack/react-query';
import { getStatisticsData, getTrendData, getSourceDistribution, getOrderStats } from '../../services/dashboardService';

/** Dashboard 统计数据 — 缓存 1 分钟 */
export const useStatistics = () => {
  return useQuery({
    queryKey: ['dashboard', 'statistics'],
    queryFn: getStatisticsData,
    staleTime: 60 * 1000,
  });
};

/** 访问趋势数据 */
export const useTrend = (days: number) => {
  return useQuery({
    queryKey: ['dashboard', 'trend', days],
    queryFn: () => getTrendData(days),
    staleTime: 60 * 1000,
  });
};

/** 来源分布 — 缓存 5 分钟（变化不频繁） */
export const useSourceDistribution = () => {
  return useQuery({
    queryKey: ['dashboard', 'source-distribution'],
    queryFn: getSourceDistribution,
    staleTime: 5 * 60 * 1000,
  });
};

/** 订单统计 */
export const useOrderStats = () => {
  return useQuery({
    queryKey: ['dashboard', 'order-stats'],
    queryFn: getOrderStats,
    staleTime: 60 * 1000,
  });
};
