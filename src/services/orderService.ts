import api from '../utils/request';

export interface OrderQuery {
  page: number;
  pageSize: number;
  status?: string;
}

export interface OrderItem {
  id: number;
  username: string;
  product_name: string;
  amount: number;
  status: string;
  created_at: string;
}

export interface OrderListResult {
  list: OrderItem[];
  total: number;
  page: number;
  pageSize: number;
}

export const fetchOrderList = (params: OrderQuery): Promise<OrderListResult> => {
  return api.get('/orders', { params });
};

export const createOrder = (data: Partial<OrderItem>): Promise<{ id: number }> => {
  return api.post('/orders', data);
};

export const updateOrder = (id: number, data: Partial<OrderItem>): Promise<void> => {
  return api.put(`/orders/${id}`, data);
};

export const deleteOrder = (id: number): Promise<void> => {
  return api.delete(`/orders/${id}`);
};
