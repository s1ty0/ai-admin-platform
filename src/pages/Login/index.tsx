import React, { useState } from 'react';
import { Card, Form, Input, Button, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useUserStore } from '../../stores/userStore';
import { login } from '../../services/authService';

const Login: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setToken, setUserInfo } = useUserStore();

  const onFinish = async (values: { username: string; password: string }) => {
    setLoading(true);
    try {
      const res = await login(values);

      setToken(res.token);
      setUserInfo({
        id: res.userInfo.id,
        username: res.userInfo.username,
        role: res.userInfo.role,
        permissions: res.userInfo.permissions,
      });

      message.success('登录成功！');
      navigate('/dashboard');
    } catch (error: unknown) {
      message.error(error instanceof Error ? error.message : '登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      background: '#f0f2f5'
    }}>
      <Card title="智能运营管理平台" style={{ width: 400 }}>
        <Form
          name='login'
          onFinish={onFinish}
          autoComplete='off'
          initialValues={{ username: 'admin', password: '123456' }}
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名!' }]}>
            <Input placeholder='用户名' />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码!' }]}>
            <Input.Password placeholder='密码' />
          </Form.Item>
          <Button type='primary' htmlType='submit' block loading={loading}>
            登录
          </Button>
        </Form>
      </Card>
    </div>
  );
};

export default Login;
