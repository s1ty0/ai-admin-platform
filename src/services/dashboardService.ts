// src/services/dashboardService.ts

// 模拟折线图数据 (近7天访问趋势)
export const getLineChartData = () => {
  return Promise.resolve({
    dates: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    values: [820, 932, 901, 934, 1290, 1330, 1320],
  });
};

// 模拟饼图数据 (用户来源分布)
export const getPieChartData = () => {
  return Promise.resolve([
    { value: 1048, name: '搜索引擎' },
    { value: 735, name: '直接访问' },
    { value: 580, name: '邮件营销' },
    { value: 484, name: '联盟广告' },
    { value: 300, name: '视频广告' },
  ]);
};

// 模拟统计卡片数据
export const getStatisticsData = () => {
  return Promise.resolve({
    totalUsers: 8848,
    totalOrders: 1234,
    totalRevenue: 98760,
    growthRate: 0.12, // 正数代表增长
  });
};