import React, { useState, useCallback } from 'react';
import { Card, Input, Button, List, Empty, message, Tag, Space } from 'antd';
import { SearchOutlined, FileTextOutlined } from '@ant-design/icons';
import { ragQuery } from '../../services/aiService';

interface RagResult {
  answer: string;
  source: string;
}

const RagSearch: React.FC = () => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<RagResult[]>([]);

  const handleSearch = useCallback(async () => {
    if (!query.trim()) {
      message.warning('请输入查询内容');
      return;
    }

    setLoading(true);
    try {
      const res = await ragQuery(query);
      setResults(prev => [
        { answer: res.data?.answer || res.answer || '暂无结果', source: res.data?.source || res.source || 'unknown' },
        ...prev,
      ].slice(0, 20));
    } catch {
      message.error('查询失败');
    } finally {
      setLoading(false);
    }
  }, [query]);

  return (
    <Card title="文档智能检索 (RAG)">
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="输入问题，AI将从企业文档中检索答案..."
          onPressEnter={handleSearch}
          prefix={<SearchOutlined />}
          size="large"
        />
        <Button type="primary" size="large" onClick={handleSearch} loading={loading}>
          检索
        </Button>
      </div>

      {results.length === 0 && !loading ? (
        <Empty description="暂无检索结果，请输入问题开始检索" image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        <List
          dataSource={results}
          loading={loading}
          renderItem={(item, index) => (
            <List.Item>
              <List.Item.Meta
                avatar={<FileTextOutlined style={{ fontSize: 20, color: '#1890ff' }} />}
                title={
                  <Space>
                    <span>检索结果 #{index + 1}</span>
                    <Tag color={item.source === 'dify_rag' ? 'blue' : 'green'}>
                      {item.source === 'dify_rag' ? 'Dify RAG' : 'AI直接回答'}
                    </Tag>
                  </Space>
                }
                description={
                  <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: 0 }}>
                    {item.answer}
                  </pre>
                }
              />
            </List.Item>
          )}
        />
      )}
    </Card>
  );
};

export default RagSearch;
