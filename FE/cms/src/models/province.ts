import { Identifiable, PaginationResponse } from './common';

export interface Province extends Identifiable {
  name?: string;
}

// DTOs for compatibility
export interface ProvinceRequestDto {
  name?: string;
  page?: number;
  pageSize?: number;
}

export type ProvinceListResponse = PaginationResponse<Province>;
