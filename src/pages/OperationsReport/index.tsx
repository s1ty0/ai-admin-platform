import React, { useState, useCallback } from 'react';
import { Card, Button, Select, Spin, message, List, Tag, Space, Typography } from 'antd';
import { FileTextOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { generateAnalysis } from '../../services/aiService';

const { Paragraph } = Typography;

const OperationsReport: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [reportType, setReportType] = useState('operations');
  const [report, setReport] = useState('');
  const [history, setHistory] = useState<{ type: string; content: string; time: string }[]>([]);

  const handleGenerate = useCallback(async () => {
    setLoading(true);
    try {
      const res = await generateAnalysis(reportType, {
        time_range: '30d',
        use_dify_workflow: true,
      });
      const content = res.data?.report || res.report || '暂无结果';
      setReport(content);
      setHistory(prev => [{
        type: reportType,
        content: content.slice(0, 100) + '...',
        time: new Date().toLocaleString(),
      }, ...prev].slice(0, 10));
    } catch {
      message.error('生成报告失败');
    } finally {
      setLoading(false);
    }
  }, [reportType]);

  const typeLabels: Record<string, string> = {
    operations: '运营洞察报告',
    user_behavior: '用户行为分析报告',
    revenue: '营收分析报告',
  };

  return (
    <div>
      <Card title="运营洞察报告" style={{ marginBottom: 16 }}
        extra={
          <Space>
            <Select
              value={reportType}
              onChange={setReportType}
              style={{ width: 180 }}
              options={[
                { value: 'operations', label: '运营洞察报告' },
                { value: 'user_behavior', label: '用户行为分析' },
                { value: 'revenue', label: '营收分析报告' },
              ]}
            />
            <Button
              type="primary"
              icon={<ThunderboltOutlined />}
              onClick={handleGenerate}
              loading={loading}
            >
              生成报告
            </Button>
          </Space>
        }
      >
        {loading ? (
          <div style={{ textAlign: 'center', padding: 60 }}>
            <Spin size="large" tip="AI正在分析数据生成报告..." />
          </div>
        ) : report ? (
          <div style={{ padding: '16px 0' }}>
            <Typography.Title level={4}>{typeLabels[reportType] || '分析报告'}</Typography.Title>
            <Paragraph>
              <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', lineHeight: 2, fontSize: 14 }}>
                {report}
              </pre>
            </Paragraph>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 60, color: '#999' }}>
            <FileTextOutlined style={{ fontSize: 48, marginBottom: 16 }} />
            <p>选择报告类型，点击"生成报告"按钮</p>
            <p>AI将基于Dify工作流分析历史数据，生成运营洞察报告</p>
          </div>
        )}
      </Card>

      {history.length > 0 && (
        <Card title="历史报告">
          <List
            dataSource={history}
            renderItem={(item) => (
              <List.Item>
                <List.Item.Meta
                  title={<Space><Tag color="blue">{typeLabels[item.type] || item.type}</Tag><span style={{ fontSize: 12, color: '#999' }}>{item.time}</span></Space>}
                  description={item.content}
                />
              </List.Item>
            )}
          />
        </Card>
      )}
    </div>
  );
};

export default OperationsReport;
