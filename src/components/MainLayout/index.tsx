// src/components/MainLayout/index.tsx
import React, { useState } from 'react'
import { Dropdown, Layout, Menu, theme, Avatar } from 'antd'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
    UserOutlined,
    CommentOutlined,
    SettingOutlined,
    DashOutlined,
    LogoutOutlined,
} from '@ant-design/icons'
import { useUserStore } from '../../stores/userStore'; // 引入 Store


const { Header, Content, Sider } = Layout;
const MainLayout: React.FC = () => {
    const [collapsed, setCollapsed] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const { logout, userInfo } = useUserStore(); // 获取退出方法
    
    // Ant Design 主题 token，用于处理颜色等样式
    const {
        token: { colorBgContainer },
    } = theme.useToken();

    const handleLogout = () => {
    logout(); // 清空 token
    navigate('/login'); // 跳转登录页
  };

    // 菜单配置：key 对应路由路径
    const menuItems = [
        {
            key: '/dashboard',
            icon: <DashOutlined />,
            label: '数据看板',
        },
        {
            key: '/users',
            icon: <UserOutlined />,
            label: '用户管理',
        },
        {
            key: '/ai-chat',
            icon: <CommentOutlined />,
            label: 'AI 助手'
        },
        {
            key: '/settings',
            icon: <SettingOutlined />,
            label: '系统设置',
        },
    ];

    const userMenuItems = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];
    
    return (
        <Layout style={{ minHeight: '100vh' }}>
            {/* 侧边栏 */}
            <Sider 
                collapsible
                collapsed={collapsed}
                onCollapse={(value) => setCollapsed(value)}>
                <div style={{
                    height: 32, 
                    margin: 16, 
                    background: 'rgba(255, 255, 255, 0.2)',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    fontWeight: 'bold'
                }}>
                    {collapsed ? 'AI' : 'Admin AI'}
                </div>
                <Menu 
                    theme='dark'
                    selectedKeys={[location.pathname]} // 高亮当前路由
                    mode='inline'
                    items={menuItems}
                    onClick={(item) => navigate(item.key)} // 点击菜单跳转
                />
            </Sider>

            {/* 右侧布局 */}
            <Layout>
                {/* 顶部导航栏 */}
                <Header style={{ padding: 0, background: colorBgContainer }}>
                    <div style={{
                        textAlign: 'right',
                        paddingRight: '20px',
                    }}>
                        {/* 这里后续放用户头像和退出登录 */}
                        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                            <div style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                <Avatar icon={<UserOutlined />} />
                                <span>{userInfo?.username || '管理员'}</span>
                            </div>
                        </Dropdown>
                    </div>
                </Header>

                {/* 内容区域 */}
                <Content>
                    {/* Outlet 类似 Vue 的 router-view，子路由会渲染在这里 */}
                    <Outlet />
                </Content>
            </Layout>
        </Layout>
    );


}


export default MainLayout;