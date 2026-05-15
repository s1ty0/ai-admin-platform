import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Card, Row, Col, Select, Button, Spin, message, Space } from 'antd';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts';
import { getTrendData, getSourceDistribution, getOrderStats } from '../../services/dashboardService';
import type { TrendData, SourceDistribution, OrderStats } from '../../services/dashboardService';
import { generateAnalysis } from '../../services/aiService';

interface DailyOrder {
  date: string;
  count: number;
  total: number;
}

const DataAnalysis: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [report, setReport] = useState('');
  const [analysisType, setAnalysisType] = useState('operations');
  const [trendData, setTrendData] = useState<TrendData | null>(null);
  const [sourceData, setSourceData] = useState<SourceDistribution[]>([]);
  const [orderStats, setOrderStats] = useState<OrderStats | null>(null);

  const loadChartData = useCallback(async () => {
    setLoading(true);
    try {
      const [trend, source, orders] = await Promise.all([
        getTrendData(30),
        getSourceDistribution(),
        getOrderStats(),
      ]);
      setTrendData(trend);
      setSourceData(source);
      setOrderStats(orders);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadChartData();
  }, [loadChartData]);

  const handleGenerateReport = useCallback(async () => {
    setAnalysisLoading(true);
    try {
      const res = await generateAnalysis(analysisType, {
        time_range: '30d',
        use_dify_workflow: true,
      });
      setReport(res.data?.report || res.report || '暂无分析结果');
    } catch {
      message.error('生成报告失败');
    } finally {
      setAnalysisLoading(false);
    }
  }, [analysisType]);

  const trendOption = useMemo(() => {
    if (!trendData) return {};
    return {
      tooltip: { trigger: 'axis' },
      legend: { data: ['页面浏览量', '独立访客'] },
      xAxis: { type: 'category', data: trendData.dates },
      yAxis: { type: 'value' },
      dataZoom: [{ type: 'inside' }, { type: 'slider' }],
      series: [
        {
          name: '页面浏览量',
          type: 'line',
          data: trendData.pageViews,
          smooth: true,
          lineStyle: { color: '#1890ff' },
          itemStyle: { color: '#1890ff' },
        },
        {
          name: '独立访客',
          type: 'line',
          data: trendData.visitors,
          smooth: true,
          lineStyle: { color: '#52c41a' },
          itemStyle: { color: '#52c41a' },
        },
      ],
    };
  }, [trendData]);

  const sourceOption = useMemo(() => ({
    tooltip: { trigger: 'item' },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      data: sourceData,
      emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.5)' } },
    }],
  }), [sourceData]);

  const orderOption = useMemo(() => {
    if (!orderStats) return {};
    const dailyData: DailyOrder[] = orderStats.dailyOrders || [];
    return {
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: dailyData.map((d) => d.date) },
      yAxis: { type: 'value' },
      dataZoom: [{ type: 'inside' }],
      series: [
        {
          name: '订单数',
          type: 'bar',
          data: dailyData.map((d) => d.count),
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#1890ff' },
              { offset: 1, color: '#69c0ff' },
            ]),
          },
        },
        {
          name: '金额',
          type: 'line',
          yAxisIndex: 0,
          data: dailyData.map((d) => d.total),
          lineStyle: { color: '#faad14' },
          itemStyle: { color: '#faad14' },
        },
      ],
    };
  }, [orderStats]);

  return (
    <div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col span={24}>
          <Card title="AI数据分析报告" extra={
            <Space>
              <Select
                value={analysisType}
                onChange={setAnalysisType}
                style={{ width: 160 }}
                options={[
                  { value: 'operations', label: '运营分析' },
                  { value: 'user_behavior', label: '用户行为分析' },
                  { value: 'revenue', label: '营收分析' },
                ]}
              />
              <Button type="primary" onClick={handleGenerateReport} loading={analysisLoading}>
                生成AI报告
              </Button>
            </Space>
          }>
            {report ? (
              <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', lineHeight: 1.8 }}>
                {report}
              </pre>
            ) : (
              <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>
                点击"生成AI报告"按钮，AI将基于历史数据生成运营洞察报告
              </div>
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={16}>
          <Card title="30天访问趋势">
            {loading ? <Spin /> : <ReactECharts option={trendOption} style={{ height: 400 }} />}
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card title="来源分布">
            {loading ? <Spin /> : <ReactECharts option={sourceOption} style={{ height: 400 }} />}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={24}>
          <Card title="订单趋势">
            {loading ? <Spin /> : <ReactECharts option={orderOption} style={{ height: 350 }} />}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DataAnalysis;
