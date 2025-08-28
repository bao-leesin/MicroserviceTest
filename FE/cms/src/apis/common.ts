// src/apis/common.ts
import axios from '@/config/axios';
import { ProvinceRequestDto, ProvinceListResponse } from '@/models/province';

const base = '/api/common';

// Enum types for the API response
export interface EnumItem {
  name: string;
  value: number;
}

export interface EnumsResponse {
  userRoles: EnumItem[];
  status: EnumItem[];
}

export const commonApi = {
  // Search provinces with pagination
  searchProvinces: (payload: ProvinceRequestDto): Promise<{ data: ProvinceListResponse }> => 
    axios.post(`${base}/search-province`, payload),

  // Get system enums (UserRole, Status, etc.)
  getEnums: (): Promise<{ data: EnumsResponse }> => 
    axios.get(`${base}/enums`),
};
