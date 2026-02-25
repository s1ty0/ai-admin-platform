// src/components/MainLayout/index.tsx
import React, { useState } from 'react'
import { Layout, Menu, theme } from 'antd'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
    DashboardOutlined,
    UserOutlined,
    CommentOutlined,
    SettingOutlined,
    DashOutlined,
} from '@ant-design/icons'

const { Header, Content, Sider } = Layout;
const MainLayout: React.FC = () => {
    const [collapsed, setCollapsed] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    
    // Ant Design 主题 token，用于处理颜色等样式
    const {
        token: { colorBgContainer },
    } = theme.useToken();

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
                <Header>
                    <div style={{
                        textAlign: 'right',
                        paddingRight: '20px',
                        cursor: 'pointer'
                    }}>
                        {/* 这里后续放用户头像和退出登录 */}
                        <span>管理员</span>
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