import React, { useCallback, useMemo } from 'react';
import { Table, Card, Form, Input, Select, Button, Space } from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import { SearchOutlined, ReloadOutlined, PlusOutlined } from '@ant-design/icons';

interface SearchField {
  name: string;
  label?: string;
  type?: 'input' | 'select';
  placeholder?: string;
  options?: { value: string; label: string }[];
  initialValue?: string;
}

interface DataTableProps<T> {
  title?: string;
  columns: ColumnsType<T>;
  dataSource: T[];
  rowKey: string;
  loading?: boolean;
  total?: number;
  page?: number;
  pageSize?: number;
  searchFields?: SearchField[];
  onSearch?: (values: Record<string, string>) => void;
  onReset?: () => void;
  onPageChange?: (page: number, pageSize: number) => void;
  onAdd?: () => void;
  addText?: string;
  showAdd?: boolean;
  extra?: React.ReactNode;
}

function DataTable<T extends Record<string, unknown>>({
  title,
  columns,
  dataSource,
  rowKey,
  loading = false,
  total = 0,
  page = 1,
  pageSize = 10,
  searchFields = [],
  onSearch,
  onReset,
  onPageChange,
  onAdd,
  addText = '新增',
  showAdd = false,
  extra,
}: DataTableProps<T>) {
  const [form] = Form.useForm();

  const handleSearch = useCallback(() => {
    const values = form.getFieldsValue();
    onSearch?.(values);
  }, [form, onSearch]);

  const handleReset = useCallback(() => {
    form.resetFields();
    onReset?.();
  }, [form, onReset]);

  const paginationConfig = useMemo(() => ({
    current: page,
    pageSize,
    total,
    showSizeChanger: true,
    showTotal: (t: number) => `共 ${t} 条数据`,
  }), [page, pageSize, total]);

  const handleTableChange = useCallback((pagination: TablePaginationConfig) => {
    onPageChange?.(pagination.current || 1, pagination.pageSize || 10);
  }, [onPageChange]);

  return (
    <Card title={title} extra={extra}>
      {searchFields.length > 0 && (
        <Form form={form} layout="inline" style={{ marginBottom: 16 }}>
          {searchFields.map((field) => (
            <Form.Item key={field.name} name={field.name} initialValue={field.initialValue}>
              {field.type === 'select' ? (
                <Select
                  style={{ width: 140 }}
                  placeholder={field.placeholder || field.label}
                  options={field.options}
                />
              ) : (
                <Input placeholder={field.placeholder || field.label || field.name} />
              )}
            </Form.Item>
          ))}
          <Form.Item>
            <Space>
              <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>搜索</Button>
              <Button icon={<ReloadOutlined />} onClick={handleReset}>重置</Button>
              {showAdd && (
                <Button type="primary" icon={<PlusOutlined />} onClick={onAdd}>{addText}</Button>
              )}
            </Space>
          </Form.Item>
        </Form>
      )}

      <Table
        columns={columns}
        dataSource={dataSource}
        rowKey={rowKey}
        loading={loading}
        pagination={paginationConfig}
        onChange={handleTableChange}
      />
    </Card>
  );
}

export default DataTable;
