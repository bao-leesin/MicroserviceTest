// src/apis/order.ts
import axios from '@/config/axios';
import {
  CreateOrderDto,
  UpdateOrderStatusDto,
  GetOrderRequest,
  UpdateOrderProductsDto,
  UpdateMultipleOrderStatusDto,
} from '@/models/order';

const base = '/api/orders';

export const orderApi = {
  createOrder: (payload: CreateOrderDto) => axios.post(`${base}`, payload),
  updateOrderProducts: (id: string, payload: UpdateOrderProductsDto) => axios.patch(`${base}/${id}/products`, payload),
  updateOrderStatus: (id: string, payload: UpdateOrderStatusDto) => axios.patch(`${base}/${id}/status`, payload),
  updateMultipleOrderStatus: (payload: UpdateMultipleOrderStatusDto) => axios.patch(`${base}/bulk-status`, payload),
  searchOrders: (params: GetOrderRequest) => axios.get(`${base}`, { params }),
  getOrderById: (id: string) => axios.get(`${base}/${id}`),
  deleteOrder: (id: string) => axios.delete(`${base}/${id}`),
};