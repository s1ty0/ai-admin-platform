import React, { useState } from 'react'
import { Dropdown, Layout, Menu, Avatar, Space, Button } from 'antd'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
    DashboardOutlined,
    UserOutlined,
    SunOutlined,
    LogoutOutlined,
    GlobalOutlined,
    MoonOutlined,
    RobotOutlined,
    BarChartOutlined,
    FileTextOutlined,
    SettingOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next';
import { useUserStore } from '../../stores/userStore';
import { useGlobalStore } from '../../stores/globalStore';
import NotificationBell from '../NotificationBell';

const { Header, Content, Sider } = Layout;

/** 菜单项与权限码的映射 */
const menuPermissionMap: Record<string, string> = {
    '/dashboard': 'dashboard:view',
    '/users': 'user:view',
    '/ai-chat': 'ai:chat',
    '/data-analysis': 'analysis:view',
    '/operations-report': 'analysis:view',
    '/settings': 'settings:view',
};

const MainLayout: React.FC = () => {
    const { t, i18n } = useTranslation();
    const [collapsed, setCollapsed] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const { logout, userInfo, permissions } = useUserStore();
    const { themeMode, toggleTheme, language, setLanguage } = useGlobalStore();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const allMenuItems = [
        { key: '/dashboard', icon: <DashboardOutlined />, label: t('menu.dashboard') },
        { key: '/users', icon: <UserOutlined />, label: t('menu.users') },
        { key: '/ai-chat', icon: <RobotOutlined />, label: t('menu.aiChat') },
        { key: '/data-analysis', icon: <BarChartOutlined />, label: t('menu.dataAnalysis') },
        { key: '/operations-report', icon: <FileTextOutlined />, label: t('menu.operationsReport') },
        { key: '/settings', icon: <SettingOutlined />, label: t('menu.settings') },
    ];

    // 根据权限码动态过滤菜单
    const menuItems = allMenuItems.filter(item => {
        const requiredPermission = menuPermissionMap[item.key];
        if (!requiredPermission) return true; // 无权限要求的菜单项始终显示
        return permissions.includes(requiredPermission);
    });

    const langMenuItems = [
        { key: 'zh', label: '中文' },
        { key: 'en', label: 'English' },
    ];

    const handleLangChange = (e: { key: string }) => {
        const lang = e.key as 'zh' | 'en';
        setLanguage(lang);
        i18n.changeLanguage(lang);
    };

    const userMenuItems = [
        {
            key: 'logout',
            icon: <LogoutOutlined />,
            label: '退出登录',
            onClick: handleLogout,
        },
    ];

    const siderStyle = {
        backgroundColor: themeMode === 'dark' ? '#001529' : '#ffffff',
        borderRight: themeMode === 'dark' ? 'none' : '1px solid #f0f0f0',
    };

    return (
        <Layout style={{ minHeight: '100vh' }}>
            <Sider
                collapsible
                collapsed={collapsed}
                onCollapse={(value) => setCollapsed(value)}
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
                    theme={themeMode === 'dark' ? 'dark' : 'light'}
                    selectedKeys={[location.pathname]}
                    mode='inline'
                    items={menuItems}
                    onClick={(item) => navigate(item.key)}
                />
            </Sider>

            <Layout>
                <Header style={{
                    padding: 0,
                    background: themeMode === 'dark' ? '#141414' : '#fff',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    paddingRight: 16,
                }}>
                    <Space size="middle">
                        <NotificationBell />

                        <Dropdown menu={{ items: langMenuItems, onClick: handleLangChange }} placement="bottomRight">
                            <Button icon={<GlobalOutlined />}>
                                {language === 'zh' ? '中文' : 'EN'}
                            </Button>
                        </Dropdown>

                        <Button
                            icon={themeMode === 'light' ? <MoonOutlined /> : <SunOutlined />}
                            onClick={toggleTheme}
                        >
                            {themeMode === 'light' ? '深色' : '浅色'}
                        </Button>

                        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                            <Space style={{ cursor: 'pointer' }}>
                                <Avatar icon={<UserOutlined />} />
                                <span>{userInfo?.username}</span>
                            </Space>
                        </Dropdown>
                    </Space>
                </Header>

                <Content style={{ margin: '16px' }}>
                    <Outlet />
                </Content>
            </Layout>
        </Layout>
    );
};

export default MainLayout;
