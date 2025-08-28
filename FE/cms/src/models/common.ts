// Common interfaces and types shared across all models

export interface Identifiable {
  id: number;
}

export interface PaginationRequest {
  page: number;
  pageSize: number;
}

export interface PaginationResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

// Common DTO patterns
export interface CreateDto extends Partial<Identifiable> {
  [key: string]: unknown;
}

export interface UpdateDto extends Identifiable {
  [key: string]: unknown;
}

export interface GetRequest extends Partial<Identifiable>, PaginationRequest {
  [key: string]: unknown;
} 