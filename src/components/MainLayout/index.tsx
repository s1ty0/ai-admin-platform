// src/components/MainLayout/index.tsx
import React, { useState } from 'react'
import { Dropdown, Layout, Menu, theme, Avatar, Space, Button } from 'antd'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
    UserOutlined,
    SunOutlined,
    LogoutOutlined,
    GlobalOutlined,
    MoonOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'; // 引入 hook
import { useUserStore } from '../../stores/userStore'; // 引入 Store
import { useGlobalStore } from '../../stores/globalStore';


const { Header, Content, Sider } = Layout;
const MainLayout: React.FC = () => {
    const { t, i18n } = useTranslation(); // i18n hook
    const [collapsed, setCollapsed] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const { logout, userInfo } = useUserStore(); // 获取退出方法
    const { themeMode, toggleTheme, language, setLanguage } = useGlobalStore();

    const handleLogout = () => {
    logout(); // 清空 token
    navigate('/login'); // 跳转登录页
  };

    // 菜单配置使用 i18n
    const menuItems = [
        { key: '/dashboard', icon: <SunOutlined />, label: t('menu.dashboard') },
        { key: '/users', icon: <UserOutlined />, label: t('menu.users') },
        { key: '/ai-chat', icon: <UserOutlined />, label: t('menu.aiChat') }, // 图标随意替换
        { key: '/settings', icon: <UserOutlined />, label: t('menu.settings') },
    ];

    // 语言切换菜单
    const langMenuItems = [
        { key: 'zh', label: '中文' },
        { key: 'en', label: 'English' },
    ];

    const handleLangChange = (e: any) => {
        const lang = e.key;
        setLanguage(lang);
        i18n.changeLanguage(lang); // 关键：同步 i18n 实例
    };

    const userMenuItems = [
    {
        key: 'logout',
        icon: <LogoutOutlined />,
        label: '退出登录',
        onClick: handleLogout,
    },
    ];

    // 关键点：Sider 的背景色需要和 Menu 的主题一致
    // Antd 浅色菜单背景是 #fff，深色菜单背景是 #001529 (默认)
    const siderStyle = {
        backgroundColor: themeMode === 'dark' ? '#001529' : '#ffffff', 
        // 如果浅色模式下想要一点边框区分，可以加这个（可选）
        borderRight: themeMode === 'dark' ? 'none' : '1px solid #f0f0f0', 
    };
    
    return (
        <Layout style={{ minHeight: '100vh' }}>
            {/* 侧边栏 */}
            <Sider 
                collapsible
                collapsed={collapsed}
                onCollapse={(value) => setCollapsed(value)}
                // 👇 应用动态背景样式
                className={themeMode === 'dark' ? 'my-dark-sider' : ''}
                style={siderStyle}
                >
                <div style={{
                    height: 32, 
                    margin: 16, 
                    background: themeMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: themeMode === 'dark' ? '#fff' : '#000',
                    fontWeight: 'bold'
                }}>
                    {collapsed ? 'AI' : 'Admin AI'}
                </div>
                <Menu 
                    theme={themeMode === 'dark' ? 'dark' : 'light'} // 动态切换菜单主题
                    selectedKeys={[location.pathname]} // 高亮当前路由
                    mode='inline'
                    items={menuItems}
                    onClick={(item) => navigate(item.key)} // 点击菜单跳转
                />
            </Sider>

            {/* 右侧布局 */}
            <Layout>
                {/* 顶部导航栏 */}
                <Header style={{ 
                    padding: 0, 
                    background: themeMode === 'dark' ? '#141414' : '#fff', // 手动适配 Header 背景
                    display: 'flex', 
                    justifyContent: 'flex-end', 
                    alignItems: 'center' 
                    }}>
                    <Space size="middle">
                    {/* 语言切换 */}
                    <Dropdown menu={{ items: langMenuItems, onClick: handleLangChange }} placement="bottomRight">
                    <Button icon={<GlobalOutlined />}>
                        {language === 'zh' ? '中文' : 'EN'}
                    </Button>
                    </Dropdown>

                    {/* 主题切换 */}
                    <Button 
                    icon={themeMode === 'light' ? <MoonOutlined /> : <SunOutlined />} 
                    onClick={toggleTheme}
                    >
                    {themeMode === 'light' ? '深色' : '浅色'}
                    </Button>

                    {/* 这里后续放用户头像和退出登录 */}
                    <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                        <Space style={{ cursor: 'pointer' }}>
                            <Avatar icon={<UserOutlined />} />
                            <span>{userInfo?.username}</span>
                        </Space>
                    </Dropdown>
                    </Space>
                </Header>

                {/* 内容区域 */}
                <Content style={{ margin: '16px' }}>
                    {/* Outlet 类似 Vue 的 router-view，子路由会渲染在这里 */}
                    <Outlet />
                </Content>
            </Layout>
        </Layout>
    );
};


export default MainLayout;