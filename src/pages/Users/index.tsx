import React, { useEffect, useState, useCallback } from 'react';
import { Table, Card, Button, Space, Tag, Popconfirm, message, Form, Input, Select, Modal } from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import { fetchUserList, deleteUser, createUser, updateUser } from '../../services/userService';
import type { UserItem, UserQuery } from '../../services/userService';
import Authorized from '../../components/Authorized';

const Users: React.FC = () => {
  const [data, setData] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [queryParams, setQueryParams] = useState<UserQuery>({ page: 1, pageSize: 10 });
  const [modalVisible, setModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);

  const [form] = Form.useForm();
  const [searchForm] = Form.useForm();

  const fetchData = useCallback(async (params: UserQuery) => {
    setLoading(true);
    try {
      const res = await fetchUserList(params);
      setData(res.list);
      setTotal(res.total);
    } catch {
      // handled by interceptor
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchData(queryParams);
  }, [queryParams, fetchData]);

  const handleSearch = () => {
    const values = searchForm.getFieldsValue();
    setQueryParams({ ...queryParams, ...values, page: 1 });
  };

  const handleReset = () => {
    searchForm.resetFields();
    setQueryParams({ page: 1, pageSize: 10, username: undefined, status: undefined });
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteUser(id);
      message.success('删除成功');
      fetchData(queryParams);
    } catch {
      // handled
    }
  };

  const handleEdit = (record: UserItem) => {
    setEditingUser(record);
    form.setFieldsValue(record);
    setModalVisible(true);
  };

  const handleAdd = () => {
    setEditingUser(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      if (editingUser) {
        await updateUser(editingUser.id, values);
        message.success('更新成功');
      } else {
        await createUser(values);
        message.success('创建成功');
      }
      setModalVisible(false);
      fetchData(queryParams);
    } catch {
      // validation error
    }
  };

  const columns: ColumnsType<UserItem> = [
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
    { title: '注册时间', dataIndex: 'created_at', width: 120 },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_, record) => (
        <Space size="middle">
          <Authorized permission="user:edit" fallback={<Button type="link" disabled size="small">编辑</Button>}>
            <Button type="link" size="small" onClick={() => handleEdit(record)}>编辑</Button>
          </Authorized>
          <Authorized permission="user:delete" fallback={<Button type="link" disabled size="small">删除</Button>}>
            <Popconfirm
              title="确定删除该用户吗？"
              onConfirm={() => handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Authorized>
        </Space>
      ),
    },
  ];

  const handleTableChange = (pagination: TablePaginationConfig) => {
    setQueryParams({
      ...queryParams,
      page: pagination.current || 1,
      pageSize: pagination.pageSize || 10,
    });
  };

  return (
    <Card>
      <Form form={searchForm} layout="inline" style={{ marginBottom: 16 }}>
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
            <Authorized permission="user:create">
              <Button type="primary" onClick={handleAdd}>新增用户</Button>
            </Authorized>
          </Space>
        </Form.Item>
      </Form>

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

      <Modal
        title={editingUser ? '编辑用户' : '新增用户'}
        open={modalVisible}
        onOk={handleModalOk}
        onCancel={() => setModalVisible(false)}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="username" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input disabled={!!editingUser} />
          </Form.Item>
          {!editingUser && (
            <Form.Item name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]}>
              <Input.Password />
            </Form.Item>
          )}
          <Form.Item name="email" label="邮箱">
            <Input />
          </Form.Item>
          <Form.Item name="role" label="角色" rules={[{ required: true }]}>
            <Select options={[
              { value: 'admin', label: '管理员' },
              { value: 'editor', label: '编辑者' },
              { value: 'viewer', label: '查看者' },
            ]} />
          </Form.Item>
          <Form.Item name="status" label="状态" rules={[{ required: true }]}>
            <Select options={[
              { value: 'active', label: '正常' },
              { value: 'inactive', label: '禁用' },
            ]} />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

export default Users;
