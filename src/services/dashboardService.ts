import api from '../utils/request';

export interface StatisticsData {
  totalUsers: number;
  totalOrders: number;
  totalRevenue: string;
  growthRate: number;
}

export interface TrendData {
  dates: string[];
  pageViews: number[];
  visitors: number[];
}

export interface SourceDistribution {
  name: string;
  value: number;
}

export interface OrderStats {
  statusStats: { status: string; count: number; total: number }[];
  dailyOrders: { date: string; count: number; total: number }[];
}

export const getStatisticsData = (): Promise<StatisticsData> => {
  return api.get('/dashboard/statistics');
};

export const getTrendData = (days: number = 7): Promise<TrendData> => {
  return api.get('/dashboard/trend', { params: { days } });
};

export const getSourceDistribution = (): Promise<SourceDistribution[]> => {
  return api.get('/dashboard/source-distribution');
};

export const getOrderStats = (): Promise<OrderStats> => {
  return api.get('/dashboard/order-stats');
};
