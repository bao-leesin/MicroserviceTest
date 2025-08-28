import { Status, UserRole } from "@/common/constants";
import { Group } from "./group";
import { Category } from "./category";
import { Product } from "./product";
import { Identifiable, GetRequest } from './common';

export interface User extends Identifiable {
  name?: string;
  companyName?: string;
  email?: string;
  phone?: string;
  address?: string;
  province?: string;
  taxCode?: string;
  deviceId?: string;
  status: Status;
  groupId?: number;
  group?: Group;
  role: UserRole;
  userProducts?: UserProduct[];
  userCategories?: UserCategory[];
}

export interface UserProduct {
  userId: number;
  user?: User;
  productId: number;
  product?: Product;
}

export interface UserCategory {
  userId: number;
  user?: User;
  categoryId: number;
  category?: Category;
}

export interface UserCreateDto {
  id?: number;
  name?: string;
  email?: string;
  phone?: string;
  companyName?: string;
  address?: string;
  province?: string;
  taxCode?: string;
  status?: Status;
  groupId?: number;
  role?: UserRole;
  password: string;
}

export interface UserRegisterDto {
  name: string;
  email: string;
  password: string;
}

export interface GetUsersRequest extends GetRequest {
  name?: string;
  groupId?: number;
  email?: string;
  phone?: string;
  status?: Status;
  products?: string[];
  categories?: string[];
  companyName?: string;
  address?: string;
  province?: string;
  taxCode?: string;
  role?: UserRole;
  deviceId?: string;
}

export interface UserUpdateContactDto extends Identifiable {
  name?: string;
  email?: string;
  phone?: string;
  companyName?: string;
  address?: string;
  province?: string;
  taxCode?: string;
  deviceId?: string;
}

export interface UserUpdateDeviceIdDto extends Identifiable {
  deviceId: string;
}

export interface UserUpdateGroupIdDto extends Identifiable {
  groupId: number;
}

export interface UserUpdatePasswordDto extends Identifiable {
  oldPassword: string;
  newPassword: string;
}

export interface UserUpdateRoleDto extends Identifiable {
  role: UserRole;
}

export interface UserUpdateStatusDto extends Identifiable {
  status: Status;
}

export interface AuthenticationUserDto {
  email: string;
  password: string;
}

export type DeleteUserDto = Identifiable;