// src/apis/product.ts
import axios from '@/config/axios';
import {
  CreateProductDto,
  UpdateProductDto,
  DeleteMultiProductsDto,
  GetProductRequest,
} from '@/models/product';

const base = '/api/products';

export const productApi = {
  createProduct: (payload: CreateProductDto) => axios.post(`${base}`, payload),
  updateProduct: (id: string, payload: UpdateProductDto) => axios.put(`${base}/${id}`, payload),
  deleteProduct: (id: string) => axios.delete(`${base}/${id}`),
  deleteProducts: (payload: DeleteMultiProductsDto) => axios.post(`${base}/bulk-delete`, payload),
  getProductById: (id: string) => axios.get(`${base}/${id}`),
  searchProducts: (params: GetProductRequest) => axios.get(`${base}`, { params }),
};