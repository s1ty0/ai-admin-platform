// src/pages/Login/index.tsx
import React from 'react';
import { Card, Form, Input, Button } from 'antd';

const Login: React.FC = () => {
  return (
    <div style={{
      height: '100vh',
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center',
      background: '#f0f2f5'
    }}>
      <Card>
        <Form>
          <Form.Item name="username" rules={[{ required: true }]}>
            <Input placeholder='用户名（随意）' />
          </Form.Item>
            
          <Form.Item name="password" rules={[{ required: true }]}>
            <Input.Password placeholder='密码（随意）' />
          </Form.Item>
          <Button type='primary' htmlType='submit' block>
            登录
          </Button>
        </Form>
      </Card>
    </div>
  );
};

export default Login;