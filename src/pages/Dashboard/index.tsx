// src/pages/Dashboard/index.tsx
import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Spin } from 'antd';
import { ArrowUpOutlined, ArrowDownOutlined, UserOutlined, ShoppingOutlined, DollarOutlined, RiseOutlined } from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts'; // 引入 ECharts 核心
import { getLineChartData, getPieChartData, getStatisticsData } from '../../services/dashboardService';


// 定义数据类型
interface StatData {
  totalUsers: number;
  totalOrders: number;
  totalRevenue: number;
  growthRate: number;
}

const Dashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);

  // 状态数据
  const [statData, setStatData] = useState<StatData | null>(null);
  const [lineData, setLineData] = useState<{ dates: string[], values: number[] } | null>(null);
  const [pieData, setPieData] = useState<{ value: number, name: string }[]>([]);

  // 初始化数据
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // 并行请求所有数据
        const [stats, line, pie] = await Promise.all([
          getStatisticsData(),
          getLineChartData(),
          getPieChartData(),
        ]);
        setStatData(stats);
        setLineData(line);
        setPieData(pie);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // ECharts 折线图配置
  const getLineOption = () => {
    if (!lineData) return {};
    return {
      title: { text: '近7天访问趋势', left: 'center' },
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: lineData.dates },
      yAxis: { type: 'value' },
      series: [{
        data: lineData.values,
        type: 'line',
        smooth: true,
        areaStyle: { // 添加区域填充色
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(24, 144, 255, 0.5)' },
            { offset: 1, color: 'rgba(24, 144, 255, 0.1)' },
          ])
        },
        lineStyle: { color: '#1890ff' },
        itemStyle: { color: '#1890ff' },
      }]
    };
  };

  // ECharts 饼图配置
  const getPieOption = () => {
    return {
      title: { text: '用户来源分布', left: 'center' },
      tooltip: { trigger: 'item' },
      legend: { orient: 'vertical', left: 'left' },
      series: [
        {
          name: '访问来源',
          type: 'pie',
          radius: '50%',
          data: pieData,
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)'
            }
          }
        }
      ]
    };
  };

  if (loading) return <Spin size="large" style={{ display: 'flex', justifyContent: 'center', marginTop: '100px' }} />;


  return (
    <div>
      {/* 1. 关键指标卡片区域 */}
      <Row gutter={[16, 16]} style={{ marginBottom: '16px' }}>
        <Col xs={24} sm={12} md={12} lg={6}>
          <Card hoverable>
            <Statistic 
              title="用户总数" 
              value={statData?.totalUsers} 
              prefix={<UserOutlined />} 
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={12} lg={6}>
          <Card hoverable>
            <Statistic 
              title="订单总数" 
              value={statData?.totalOrders} 
              prefix={<ShoppingOutlined />} 
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={12} lg={6}>
          <Card hoverable>
            <Statistic 
              title="总收入 (元)" 
              value={statData?.totalRevenue} 
              prefix={<DollarOutlined />} 
              precision={2} // 保留两位小数
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={12} lg={6}>
          <Card hoverable>
            <Statistic 
              title="增长率" 
              value={Math.abs(statData?.growthRate || 0) * 100} 
              precision={2}
              valueStyle={{ color: (statData?.growthRate || 0) >= 0 ? '#3f8600' : '#cf1322' }}
              prefix={(statData?.growthRate || 0) >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
              suffix="%"
            />
          </Card>
        </Col>
      </Row>

      {/* 2. 图表区域 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={24} md={16}>
          <Card>
            <ReactECharts option={getLineOption()} />
          </Card>
        </Col>
        <Col xs={24} sm={24} md={8}>
          <Card>
            <ReactECharts option={getPieOption()} />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;