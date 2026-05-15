import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Layout, Input, Button, List, Card, Space, Spin, message, Popconfirm, Empty, Tabs } from 'antd';
import { SendOutlined, FileTextOutlined, MailOutlined, BulbOutlined, DeleteOutlined, PlusOutlined, MessageOutlined, SearchOutlined, CodeOutlined, StopOutlined } from '@ant-design/icons';
import { streamChat, textToSql } from '../../services/aiService';
import type { TextToSqlResult } from '../../services/aiService';
import { theme } from 'antd';
import { useChatStore } from '../../stores/chatStore';
import type { Message } from '../../stores/chatStore';

const { Sider, Content } = Layout;
const { TextArea } = Input;

const AIChat: React.FC = () => {
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('chat');
  const [sqlResult, setSqlResult] = useState<TextToSqlResult | null>(null);
  const [sqlLoading, setSqlLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const {
    sessions,
    currentSessionId,
    createSession,
    deleteSession,
    selectSession,
    addMessageToCurrentSession,
    updateLastMessage,
    getCurrentSession
  } = useChatStore();

  const currentSession = getCurrentSession();
  const chatBoxRef = useRef<HTMLDivElement>(null);
  const { token } = theme.useToken();

  useEffect(() => {
    chatBoxRef.current?.scrollTo(0, chatBoxRef.current.scrollHeight);
  }, [currentSession?.messages]);

  useEffect(() => {
    if (sessions.length === 0) {
      createSession();
    } else if (!currentSessionId) {
      selectSession(sessions[0].id);
    }
  }, [sessions, currentSessionId, createSession, selectSession]);

  const handleSend = useCallback(async () => {
    if (!inputValue.trim() || loading || !currentSession) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      timestamp: Date.now(),
    };

    addMessageToCurrentSession(userMessage);
    setInputValue('');
    setLoading(true);

    const aiMessageId = (Date.now() + 1).toString();
    addMessageToCurrentSession({
      id: aiMessageId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    });

    // 创建 AbortController 用于中断
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      let fullContent = '';
      const historyForAPI = currentSession.messages.slice(-10).map(m => ({ role: m.role, content: m.content }));

      await streamChat({
        messages: [...historyForAPI, { role: 'user', content: userMessage.content }],
        onMessage: (text) => {
          fullContent += text;
          updateLastMessage(fullContent);
        },
        signal: controller.signal,
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        // 用户主动中断，不显示错误
        message.info('已停止生成');
      } else {
        message.error('AI 响应出错');
        updateLastMessage('抱歉，发生了错误，请重试。');
      }
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [inputValue, loading, currentSession, addMessageToCurrentSession, updateLastMessage]);

  /** 中断当前 AI 生成 */
  const handleStop = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const handleTextToSql = useCallback(async () => {
    if (!inputValue.trim()) {
      message.warning('请输入查询问题');
      return;
    }

    setSqlLoading(true);
    try {
      const result = await textToSql(inputValue);
      setSqlResult(result);
    } catch {
      message.error('查询失败');
    } finally {
      setSqlLoading(false);
    }
  }, [inputValue]);

  const handleTemplate = (type: string) => {
    const templates: Record<string, string> = {
      report: '请帮我写一份本周的工作周报，包含项目进度、遇到的问题和下周计划。',
      email: '请帮我回复一封礼貌的商务邮件，告知对方我们已经收到了货物，预计下周付款。',
      idea: '我需要一个关于"宠物社交APP"的推广文案，请给出3个有创意的Slogan。',
      sql: '查询最近7天的用户注册数量',
      analysis: '分析近30天的运营数据趋势',
    };
    setInputValue(templates[type] || '');
  };

  const renderChatArea = () => (
    currentSession ? (
      <>
        <div
          ref={chatBoxRef}
          style={{ flex: 1, padding: '24px', overflowY: 'auto', background: token.colorBgContainer }}
        >
          {currentSession.messages.map((msg) => (
            <div
              key={msg.id}
              style={{ marginBottom: '16px', textAlign: msg.role === 'user' ? 'right' : 'left' }}
            >
              <Card
                size="small"
                style={{
                  display: 'inline-block',
                  maxWidth: '70%',
                  background: msg.role === 'user' ? token.colorPrimary : token.colorBgContainer,
                  color: msg.role === 'user' ? '#fff' : token.colorText,
                  borderRadius: '12px',
                  textAlign: 'left'
                }}
              >
                {msg.role === 'assistant' && loading && !msg.content ? (
                  <Spin size="small" />
                ) : (
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                    {msg.content}
                  </pre>
                )}
              </Card>
            </div>
          ))}
        </div>

        <div style={{ padding: '16px', borderTop: `1px solid ${token.colorBorder}`, background: token.colorBgContainer }}>
          <Space style={{ marginBottom: '12px' }}>
            <Button icon={<FileTextOutlined />} onClick={() => handleTemplate('report')}>生成周报</Button>
            <Button icon={<MailOutlined />} onClick={() => handleTemplate('email')}>邮件回复</Button>
            <Button icon={<BulbOutlined />} onClick={() => handleTemplate('idea')}>文案创意</Button>
            <Button icon={<CodeOutlined />} onClick={() => handleTemplate('sql')}>SQL查询</Button>
          </Space>
          <div style={{ display: 'flex', gap: '12px' }}>
            <TextArea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="请输入..."
              autoSize={{ minRows: 2, maxRows: 4 }}
              onPressEnter={(e) => {
                if (!e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
            />
            <Button type="primary" icon={<SendOutlined />} onClick={handleSend} loading={loading} style={{ height: 'auto' }}>
              发送
            </Button>
            {loading && (
              <Button danger icon={<StopOutlined />} onClick={handleStop} style={{ height: 'auto' }}>
                停止
              </Button>
            )}
          </div>
        </div>
      </>
    ) : (
      <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <Empty description="请选择或创建一个对话" />
      </div>
    )
  );

  const renderSqlQuery = () => (
    <div style={{ flex: 1, padding: '24px', overflowY: 'auto' }}>
      <Card title="自然语言查询 (Text-to-SQL)" style={{ marginBottom: 16 }}>
        <p style={{ color: token.colorTextSecondary }}>
          用自然语言描述你想查询的数据，AI将自动生成SQL语句并执行查询。
        </p>
        <div style={{ display: 'flex', gap: '12px', marginBottom: 16 }}>
          <TextArea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="例如：查询最近7天的用户注册数量"
            autoSize={{ minRows: 2, maxRows: 4 }}
          />
          <Button
            type="primary"
            icon={<SearchOutlined />}
            onClick={handleTextToSql}
            loading={sqlLoading}
            style={{ height: 'auto' }}
          >
            查询
          </Button>
        </div>
        <Space>
          <Button size="small" onClick={() => setInputValue('查询所有活跃用户的数量')}>活跃用户数</Button>
          <Button size="small" onClick={() => setInputValue('查询每个产品名称的订单总数和总金额')}>订单统计</Button>
          <Button size="small" onClick={() => setInputValue('查询今天的新注册用户')}>今日新用户</Button>
        </Space>
      </Card>

      {sqlResult && (
        <Card title="查询结果">
          {sqlResult.success ? (
            <>
              <Card size="small" type="inner" title="生成的SQL" style={{ marginBottom: 12 }}>
                <code style={{ fontSize: 13 }}>{sqlResult.sql}</code>
              </Card>
              {sqlResult.data && sqlResult.data.length > 0 && (
                <Card size="small" type="inner" title={`查询结果 (${sqlResult.total} 条)`}>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                      <thead>
                        <tr>
                          {sqlResult.columns?.map(col => (
                            <th key={col} style={{ border: `1px solid ${token.colorBorder}`, padding: '8px', background: token.colorBgContainer }}>
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {sqlResult.data.slice(0, 50).map((row, i) => (
                          <tr key={i}>
                            {sqlResult.columns?.map(col => (
                              <td key={col} style={{ border: `1px solid ${token.colorBorder}`, padding: '8px' }}>
                                {String((row as Record<string, unknown>)[col] ?? '')}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </>
          ) : (
            <Card size="small" type="inner" title="错误信息">
              <p style={{ color: '#ff4d4f' }}>{sqlResult.error}</p>
              {sqlResult.sql && (
                <pre style={{ background: token.colorBgContainer, padding: 8, borderRadius: 4 }}>
                  {sqlResult.sql}
                </pre>
              )}
            </Card>
          )}
        </Card>
      )}
    </div>
  );

  return (
    <Layout style={{ height: 'calc(100vh - 112px)', background: token.colorBgContainer }}>
      <Sider width={260} theme="light" style={{ borderRight: `1px solid ${token.colorBorder}`, display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '16px' }}>
          <Button type="primary" icon={<PlusOutlined />} block onClick={createSession}>
            新建对话
          </Button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          <List
            dataSource={sessions}
            renderItem={(item) => (
              <List.Item
                style={{
                  padding: '12px 16px',
                  cursor: 'pointer',
                  background: item.id === currentSessionId ? token.colorPrimaryBgHover : 'transparent',
                  borderBottom: `1px solid ${token.colorBorder}`
                }}
                onClick={() => selectSession(item.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                  <Space>
                    <MessageOutlined />
                    <span style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: '140px'
                    }}>
                      {item.title}
                    </span>
                  </Space>

                  <Popconfirm
                    title="确定删除该对话？"
                    onConfirm={(e) => {
                      e?.stopPropagation();
                      deleteSession(item.id);
                    }}
                    onCancel={(e) => e?.stopPropagation()}
                    okText="确定"
                    cancelText="取消"
                  >
                    <Button
                      type="text"
                      size="small"
                      icon={<DeleteOutlined />}
                      danger
                      onClick={(e) => e.stopPropagation()}
                    />
                  </Popconfirm>
                </div>
              </List.Item>
            )}
          />
        </div>
      </Sider>

      <Content style={{ display: 'flex', flexDirection: 'column' }}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          style={{ padding: '0 24px' }}
          items={[
            { key: 'chat', label: '智能对话', children: renderChatArea() },
            { key: 'sql', label: '数据查询', children: renderSqlQuery() },
          ]}
        />
      </Content>
    </Layout>
  );
};

export default AIChat;
