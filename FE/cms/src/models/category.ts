// src/models/categoryModels.ts
import { Identifiable, GetRequest } from './common';

export interface Category extends Identifiable {
  name?: string;
  parentId?: number;
  parent?: Category;
  children?: Category[];
  tags?: CategoryTag[];
}

export interface CategoryTag extends Identifiable {
  tag?: string;
  categoryId: number;
  category?: Category;
}

// Legacy DTOs for API compatibility
export interface CreateCategoryDto {
  id?: number;
  name?: string;
  parentId?: number;
  tags?: string[];
}

export interface UpdateCategoryDto extends Identifiable {
  name?: string;
  parentId?: number;
  tags?: string[];
}

export interface DeleteMultiCategoriesDto {
  categoryIds: number[];
}

export interface GetCategoryRequest extends GetRequest {
  name?: string;
  tags?: string[];
  parentId?: number;
}
