import React, { useState, useMemo } from 'react';
import { Card, Row, Col, Statistic, Spin, Segmented } from 'antd';
import { ArrowUpOutlined, ArrowDownOutlined, UserOutlined, ShoppingOutlined, DollarOutlined } from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts';
import { useStatistics, useTrend, useSourceDistribution, useOrderStats } from '../../hooks/queries';

const Dashboard: React.FC = () => {
  const [trendDays, setTrendDays] = useState<number>(7);

  // React Query — 每个数据源独立缓存，独立加载
  const { data: statData, isLoading: statLoading } = useStatistics();
  const { data: trendData, isLoading: trendLoading } = useTrend(trendDays);
  const { data: sourceData, isLoading: sourceLoading } = useSourceDistribution();
  const { data: orderStats, isLoading: orderLoading } = useOrderStats();

  const isLoading = statLoading || trendLoading || sourceLoading || orderLoading;

  const getLineOption = useMemo(() => {
    if (!trendData) return {};
    return {
      title: { text: `近${trendDays}天访问趋势`, left: 'center' },
      tooltip: { trigger: 'axis' },
      legend: { data: ['页面浏览量', '独立访客'], top: 30 },
      xAxis: { type: 'category', data: trendData.dates },
      yAxis: { type: 'value' },
      series: [
        {
          name: '页面浏览量',
          data: trendData.pageViews,
          type: 'line',
          smooth: true,
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(24, 144, 255, 0.5)' },
              { offset: 1, color: 'rgba(24, 144, 255, 0.1)' },
            ])
          },
          lineStyle: { color: '#1890ff' },
          itemStyle: { color: '#1890ff' },
        },
        {
          name: '独立访客',
          data: trendData.visitors,
          type: 'line',
          smooth: true,
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(82, 196, 26, 0.5)' },
              { offset: 1, color: 'rgba(82, 196, 26, 0.1)' },
            ])
          },
          lineStyle: { color: '#52c41a' },
          itemStyle: { color: '#52c41a' },
        },
      ]
    };
  }, [trendData, trendDays]);

  const getPieOption = useMemo(() => {
    return {
      title: { text: '用户来源分布', left: 'center' },
      tooltip: { trigger: 'item' },
      legend: { orient: 'vertical', left: 'left' },
      series: [
        {
          name: '访问来源',
          type: 'pie',
          radius: '50%',
          data: sourceData || [],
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
  }, [sourceData]);

  const getOrderBarOption = useMemo(() => {
    if (!orderStats) return {};
    return {
      title: { text: '订单状态分布', left: 'center' },
      tooltip: { trigger: 'axis' },
      xAxis: {
        type: 'category',
        data: orderStats.statusStats.map(s => {
          const map: Record<string, string> = { pending: '待处理', completed: '已完成', cancelled: '已取消', refunded: '已退款' };
          return map[s.status] || s.status;
        }),
      },
      yAxis: { type: 'value' },
      series: [
        {
          name: '订单数',
          data: orderStats.statusStats.map(s => s.count),
          type: 'bar',
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#1890ff' },
              { offset: 1, color: '#69c0ff' },
            ])
          },
        },
      ]
    };
  }, [orderStats]);

  if (isLoading && !statData) {
    return <Spin size="large" style={{ display: 'flex', justifyContent: 'center', marginTop: '100px' }} />;
  }

  return (
    <div>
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
              value={Number(statData?.totalRevenue || 0)}
              prefix={<DollarOutlined />}
              precision={2}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={12} lg={6}>
          <Card hoverable>
            <Statistic
              title="增长率"
              value={Math.abs((statData?.growthRate || 0) * 100)}
              precision={2}
              valueStyle={{ color: (statData?.growthRate || 0) >= 0 ? '#3f8600' : '#cf1322' }}
              prefix={(statData?.growthRate || 0) >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
              suffix="%"
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: '16px' }}>
        <Col xs={24} sm={24} md={16}>
          <Card
            extra={
              <Segmented
                options={[
                  { label: '7天', value: 7 },
                  { label: '14天', value: 14 },
                  { label: '30天', value: 30 },
                ]}
                value={trendDays}
                onChange={(val) => setTrendDays(val as number)}
              />
            }
          >
            {trendLoading ? <Spin /> : <ReactECharts option={getLineOption} style={{ height: 350 }} />}
          </Card>
        </Col>
        <Col xs={24} sm={24} md={8}>
          <Card>
            {sourceLoading ? <Spin /> : <ReactECharts option={getPieOption} style={{ height: 350 }} />}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24}>
          <Card>
            {orderLoading ? <Spin /> : <ReactECharts option={getOrderBarOption} style={{ height: 300 }} />}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
