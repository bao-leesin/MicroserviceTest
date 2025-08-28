// src/models/productModels.ts
import { ProductType } from '@/common/constants';
import { Partner } from "./partner";
import { Category } from "./category";
import { Identifiable, GetRequest } from './common';

export interface Product extends Identifiable {
  name?: string;
  description?: string;
  thumbnail?: string;
  preview?: string;
  type: ProductType;
  duration: number;
  partnerId?: number;
  partner?: Partner;
  price: number;
  publishedDate: string;
  createdDate: string;
  categories?: ProductCategory[];
  tags?: ProductTag[];
}

export interface ProductCategory {
  productId: number;
  product?: Product;
  categoryId: number;
  category?: Category;
}

export interface ProductTag extends Identifiable {
  tag?: string;
  productId: number;
  product?: Product;
}

export interface CreateProductDto {
  id?: number;
  name?: string;
  description?: string;
  preview?: string;
  partnerId?: number;
  categoryId?: number[];
  price: number;
  publishedDate: string;
  type: ProductType;
  thumbnail?: string;
  duration?: number;
  tags?: string[];
}

export interface UpdateProductDto extends Identifiable {
  name?: string;
  description?: string;
  preview?: string;
  partnerId?: number;
  categoryId?: number[];
  price?: number;
  publishedDate?: string;
  type?: ProductType;
  thumbnail?: string;
  duration?: number;
  tags?: string[];
}

// Legacy DTOs for API compatibility
export interface DeleteMultiProductsDto {
  productIds: number[];
}

export interface GetProductRequest extends GetRequest {
  name?: string;
  description?: string;
  type?: ProductType;
  partnerId?: number;
  categoryId?: number[];
  tags?: string[];
  durationFrom?: number;
  durationTo?: number;
  createdFrom?: string;
  createdTo?: string;
  publishedFrom?: string;
  publishedTo?: string;
  minPrice?: number;
  maxPrice?: number;
}
