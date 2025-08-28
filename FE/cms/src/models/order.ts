import { OrderStatus } from "@/common/constants";
import { Product } from "./product";
import { User } from "./user";
import { Identifiable, GetRequest } from './common';

export interface Order extends Identifiable {
  userId?: number;
  user?: User;
  createdDate: string;
  modifiedDate?: string;
  finishedDate?: string;
  status: OrderStatus;
  products?: OrderProduct[];
}

export interface OrderProduct {
  orderId: number;
  order?: Order;
  productId: number;
  product?: Product;
}

export interface CreateOrderDto {
  id?: number;
  userId: number;
  productIds: number[];
}

export interface UpdateOrderProductsDto extends Identifiable {
  userId: number;
  productIds: number[];
}

// Legacy DTOs for API compatibility
export interface UpdateMultipleOrderStatusDto {
  orderIds: number[];
  status: OrderStatus;
}

export interface GetOrderRequest extends GetRequest {
  userId?: number;
  productIds?: number[];
  status?: OrderStatus;
}

export interface UpdateOrderStatusDto extends Identifiable {
  userId: number;
  status: OrderStatus;
}
