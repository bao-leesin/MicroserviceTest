// src/apis/category.ts
import axios from '@/config/axios';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  DeleteMultiCategoriesDto,
  GetCategoryRequest,
} from '@/models/category';

const base = '/api/categories';

export const categoryApi = {
  createCategory: (payload: CreateCategoryDto) => axios.post(`${base}`, payload),
  createCategories: (payload: CreateCategoryDto[]) => axios.post(`${base}/bulk`, payload),
  updateCategory: (id: string, payload: UpdateCategoryDto) => axios.put(`${base}/${id}`, payload),
  updateCategories: (payload: UpdateCategoryDto[]) => axios.put(`${base}/bulk`, payload),
  deleteCategory: (id: string) => axios.delete(`${base}/${id}`),
  deleteCategories: (payload: DeleteMultiCategoriesDto) => axios.post(`${base}/bulk-delete`, payload),
  getCategoryById: (id: string) => axios.get(`${base}/${id}`),
  searchCategories: (params: GetCategoryRequest) => axios.get(`${base}`, { params }),
};