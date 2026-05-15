import React from 'react';
import { Card, Form, Select, Switch, Divider, Space, Typography } from 'antd';
import { useGlobalStore } from '../../stores/globalStore';
import { useTranslation } from 'react-i18next';
import SmartForm from '../../components/SmartForm';
import { message } from 'antd';

const { Title } = Typography;

const Settings: React.FC = () => {
  const { themeMode, toggleTheme, language, setLanguage } = useGlobalStore();
  const { i18n } = useTranslation();

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang as 'zh' | 'en');
    i18n.changeLanguage(lang);
    message.success('语言切换成功');
  };

  const systemFields = [
    { name: 'siteName', label: '站点名称', placeholder: '请输入站点名称', initialValue: '智能运营管理平台' },
    { name: 'siteDescription', label: '站点描述', type: 'textarea' as const, placeholder: '请输入站点描述', aiFillable: true },
    { name: 'adminEmail', label: '管理员邮箱', placeholder: '请输入管理员邮箱' },
    { name: 'defaultRole', label: '默认用户角色', type: 'select' as const, options: [
      { value: 'viewer', label: '查看者' },
      { value: 'editor', label: '编辑者' },
      { value: 'admin', label: '管理员' },
    ]},
  ];

  const aiFields = [
    { name: 'aiModel', label: 'AI模型', type: 'select' as const, options: [
      { value: 'dify', label: 'Dify (推荐)' },
      { value: 'zhipu', label: '智谱 GLM' },
    ], initialValue: 'dify' },
    { name: 'difyApiUrl', label: 'Dify API地址', placeholder: 'https://api.dify.ai/v1' },
    { name: 'difyApiKey', label: 'Dify API Key', placeholder: '请输入Dify API Key' },
    { name: 'maxTokens', label: '最大Token数', placeholder: '4096', initialValue: '4096' },
    { name: 'temperature', label: '温度参数', placeholder: '0.7', initialValue: '0.7' },
    { name: 'systemPrompt', label: '系统提示词', type: 'textarea' as const, placeholder: '请输入系统提示词', aiFillable: true },
  ];

  return (
    <div>
      <Card title="基本设置" style={{ marginBottom: 16 }}>
        <Form layout="vertical" style={{ maxWidth: 600 }}>
          <Form.Item label="主题模式">
            <Switch
              checked={themeMode === 'dark'}
              onChange={toggleTheme}
              checkedChildren="深色"
              unCheckedChildren="浅色"
            />
          </Form.Item>
          <Form.Item label="语言">
            <Select
              value={language}
              onChange={handleLanguageChange}
              style={{ width: 200 }}
              options={[
                { value: 'zh', label: '中文' },
                { value: 'en', label: 'English' },
              ]}
            />
          </Form.Item>
        </Form>
      </Card>

      <Card title="系统设置" style={{ marginBottom: 16 }}>
        <SmartForm
          fields={systemFields}
          onSubmit={() => { message.success('系统设置保存成功'); }}
          aiContext="这是一个智能运营管理平台的系统设置"
        />
      </Card>

      <Card title="AI设置" style={{ marginBottom: 16 }}>
        <SmartForm
          fields={aiFields}
          onSubmit={() => { message.success('AI设置保存成功'); }}
          aiContext="这是一个AI运营管理平台的AI配置，包括模型选择、API配置和提示词设置"
        />
      </Card>

      <Card title="关于系统">
        <Title level={4}>React + Node.js 智能运营管理平台</Title>
        <Divider />
        <Space direction="vertical" style={{ width: '100%' }}>
          <p><strong>技术栈：</strong>React 19 + TypeScript + Vite + Ant Design + Node.js + Express + SQLite + Dify + FastAPI</p>
          <p><strong>架构特点：</strong></p>
          <ul>
            <li>前后端分离：React + Node.js 处理核心业务逻辑</li>
            <li>AI网关解耦：FastAPI 作为 AI 专属网关，对接 Dify</li>
            <li>流式对话：SSE 实现低延迟流式输出</li>
            <li>Text-to-SQL：自然语言查询，自动生成SQL</li>
            <li>RAG检索：企业文档智能检索与问答</li>
            <li>WebSocket：实时通信与消息推送</li>
            <li>JWT认证 + API限流 + 错误处理中间件</li>
          </ul>
        </Space>
      </Card>
    </div>
  );
};

export default Settings;
