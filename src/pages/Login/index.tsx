// src/pages/Login/index.tsx
import React, { useState } from 'react';
import { Card, Form, Input, Button, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useUserStore } from '../../stores/userStore';
import { mockLogin } from '../../services/userService';

const Login: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  
  // 从 Store 中获取方法
  const { setToken, setUserInfo } = useUserStore();

  const onFinish = async (values: { username: string; password: string }) => {
    setLoading(true);
    try {
      const res = await mockLogin(values.username, values.password);
      
      // 1. 保存 Token 和用户信息到全局状态 (自动持久化到 localStorage)
      setToken(res.token);
      setUserInfo(res.userInfo);
      
      message.success('登录成功！');
      
      // 2. 跳转到首页
      navigate('/dashboard');
    } catch (error: any) {
      message.error(error.message || '登录失败');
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
      <Card>
        <Form
          name='login'
          onFinish={onFinish}
          autoComplete='off'
          initialValues={{ username: 'admin', password: '123456' }} // 方便测试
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