// src/apis/function.ts
import axios from '@/config/axios';
import {
  CreateFunctionDto,
  UpdateFunctionDto,
  DeleteFunctionDto,
  GetFunctionRequest,
} from '@/models/function';

const base = '/api/functions';

export const functionApi = {
  createFunction: (payload: CreateFunctionDto) => axios.post(`${base}`, payload),
  createFunctions: (payload: CreateFunctionDto[]) => axios.post(`${base}/bulk`, payload),
  updateFunction: (id: string, payload: UpdateFunctionDto) => axios.put(`${base}/${id}`, payload),
  updateFunctions: (payload: UpdateFunctionDto[]) => axios.put(`${base}/bulk`, payload),
  deleteFunction: (id: string) => axios.delete(`${base}/${id}`),
  getFunctionById: (id: string) => axios.get(`${base}/${id}`),
  searchFunctions: (params: GetFunctionRequest) => axios.get(`${base}`, { params }),
};