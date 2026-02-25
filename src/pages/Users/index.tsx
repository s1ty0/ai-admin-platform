// src/pages/Users/index.tsx
import React, { useEffect, useState } from 'react';
import { Table, Card, Button, Space, Tag, Popconfirm, message, Form, Input, Select } from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import { fetchUserList, deleteUser } from '../../services/userService';
import { usePermission } from '../../hooks/useAuth';

// 定义用户数据类型
interface UserType {
  id: number;
  username: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
}

// 定义查询参数类型
interface ParamsType {
  page: number;
  pageSize: number;
  username?: string;
  status?: string;
}

const Users: React.FC = () => {
  const [data, setData] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [queryParams, setQueryParams] = useState<ParamsType>({ page: 1, pageSize: 10 });
  
  const [form] = Form.useForm();
  const hasDeletePermission = usePermission('delete'); // 获取删除权限

  // 获取数据函数
  const fetchData = async (params: ParamsType) => {
    setLoading(true);
    try {
      // @ts-ignore 忽略类型检查简化演示
      const res: any = await fetchUserList(params);
      setData(res.list);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  };

  // 初始化加载
  useEffect(() => {
    fetchData(queryParams);
  }, [queryParams]);

  // 搜索事件
  const handleSearch = () => {
    const values = form.getFieldsValue();
    setQueryParams({ ...queryParams, ...values, page: 1 }); // 搜索时重置页码为1
  };

  // 重置事件
  const handleReset = () => {
    form.resetFields();
    setQueryParams({ page: 1, pageSize: 10, username: undefined, status: undefined });
  };

  // 删除事件
  const handleDelete = async (id: number) => {
    await deleteUser(id);
    message.success('删除成功');
    fetchData(queryParams); // 刷新当前页
  };

  // 表格列定义
  const columns: ColumnsType<UserType> = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    { title: '用户名', dataIndex: 'username', width: 120 },
    { title: '邮箱', dataIndex: 'email' },
    { 
      title: '角色', 
      dataIndex: 'role',
      render: (role) => {
        const colorMap: Record<string, string> = { admin: 'red', editor: 'blue', viewer: 'green' };
        return <Tag color={colorMap[role]}>{role.toUpperCase()}</Tag>;
      }
    },
    { 
      title: '状态', 
      dataIndex: 'status',
      render: (status) => (
        <Tag color={status === 'active' ? 'success' : 'warning'}>
          {status === 'active' ? '正常' : '禁用'}
        </Tag>
      )
    },
    { title: '注册时间', dataIndex: 'createdAt', width: 120 },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, record) => (
        <Space size="middle">
          <Button type="link" size="small">编辑</Button>
          
          {/* 权限控制核心：如果没有权限，按钮不显示或禁用 */}
          {hasDeletePermission ? (
            <Popconfirm
              title="确定删除该用户吗？"
              onConfirm={() => handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          ) : (
            <Button type="link" disabled size="small">删除</Button>
          )}
        </Space>
      ),
    },
  ];

  // 分页变化处理
  const handleTableChange = (pagination: TablePaginationConfig) => {
    setQueryParams({
      ...queryParams,
      page: pagination.current || 1,
      pageSize: pagination.pageSize || 10,
    });
  };

  return (
    <Card>
      {/* 搜索区域 */}
      <Form 
        form={form} 
        layout="inline" 
        style={{ marginBottom: 16 }}
      >
        <Form.Item name="username">
          <Input placeholder="请输入用户名" />
        </Form.Item>
        <Form.Item name="status" initialValue="all">
          <Select
            style={{ width: 120 }}
            options={[
              { value: 'all', label: '全部状态' },
              { value: 'active', label: '正常' },
              { value: 'inactive', label: '禁用' },
            ]}
          />
        </Form.Item>
        <Form.Item>
          <Space>
            <Button type="primary" onClick={handleSearch}>搜索</Button>
            <Button onClick={handleReset}>重置</Button>
          </Space>
        </Form.Item>
      </Form>

      {/* 表格区域 */}
      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={{
          current: queryParams.page,
          pageSize: queryParams.pageSize,
          total: total,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条数据`,
        }}
        onChange={handleTableChange}
      />
    </Card>
  );
};

export default Users;