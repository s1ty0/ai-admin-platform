import React, { useState, useCallback } from 'react';
import { Form, Input, Select, Button, Space, message, Tooltip } from 'antd';
import { RobotOutlined, LoadingOutlined } from '@ant-design/icons';
import type { Rule } from 'antd/es/form';
import { streamChat } from '../../services/aiService';

interface SmartFormField {
  name: string;
  label: string;
  type?: 'input' | 'textarea' | 'select';
  placeholder?: string;
  options?: { value: string; label: string }[];
  rules?: Rule[];
  aiFillable?: boolean;
}

interface SmartFormProps {
  fields: SmartFormField[];
  initialValues?: Record<string, unknown>;
  onSubmit: (values: Record<string, unknown>) => void | Promise<void>;
  onCancel?: () => void;
  aiContext?: string;
  loading?: boolean;
}

const SmartForm: React.FC<SmartFormProps> = ({
  fields,
  initialValues,
  onSubmit,
  onCancel,
  aiContext,
  loading = false,
}) => {
  const [form] = Form.useForm();
  const [aiLoading, setAiLoading] = useState<string | null>(null);

  const handleAiFill = useCallback(async (fieldName: string, fieldLabel: string) => {
    setAiLoading(fieldName);
    try {
      const prompt = aiContext
        ? `${aiContext}\n\n请为"${fieldLabel}"字段生成合适的内容，只返回内容本身，不要解释。`
        : `请为表单字段"${fieldLabel}"生成合适的示例内容，只返回内容本身，不要解释。`;

      let result = '';
      await streamChat([{ role: 'user', content: prompt }], (text) => {
        result += text;
      });

      form.setFieldValue(fieldName, result.trim());
      message.success('AI填充完成');
    } catch {
      message.error('AI填充失败');
    } finally {
      setAiLoading(null);
    }
  }, [aiContext, form]);

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={initialValues}
      onFinish={onSubmit}
    >
      {fields.map((field) => (
        <Form.Item
          key={field.name}
          name={field.name}
          label={
            <Space>
              {field.label}
              {field.aiFillable !== false && (
                <Tooltip title="AI辅助填写">
                  <Button
                    type="link"
                    size="small"
                    icon={aiLoading === field.name ? <LoadingOutlined /> : <RobotOutlined />}
                    onClick={() => handleAiFill(field.name, field.label)}
                    disabled={!!aiLoading}
                  />
                </Tooltip>
              )}
            </Space>
          }
          rules={field.rules}
        >
          {field.type === 'textarea' ? (
            <Input.TextArea placeholder={field.placeholder} rows={4} />
          ) : field.type === 'select' ? (
            <Select placeholder={field.placeholder} options={field.options} />
          ) : (
            <Input placeholder={field.placeholder} />
          )}
        </Form.Item>
      ))}

      <Form.Item>
        <Space>
          <Button type="primary" htmlType="submit" loading={loading}>提交</Button>
          {onCancel && <Button onClick={onCancel}>取消</Button>}
        </Space>
      </Form.Item>
    </Form>
  );
};

export default SmartForm;
