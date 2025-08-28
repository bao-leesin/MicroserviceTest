// Utility functions to transform DTOs between new and legacy formats
import { User, UserCreateDto, UserUpdateContactDto, UserUpdateDeviceIdDto, UserUpdateGroupIdDto, UserUpdatePasswordDto, UserUpdateRoleDto, UserUpdateStatusDto } from '@/models/user';
import { Category } from '@/models/category';
import { Product } from '@/models/product';
import { Group } from '@/models/group';
import { Function } from '@/models/function';
import { Order } from '@/models/order';

// User DTO transformers
export function transformUserResultToLegacy(user: User) {
  return {
    ...user,
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    companyName: user.companyName,
    address: user.address,
    province: user.province,
    taxCode: user.taxCode,
    status: user.status,
    groupInfo: user.group,
    products: user.userProducts,
    categories: user.userCategories,
    role: user.role,
  };
}

export function transformUserCreateToLegacy(user: UserCreateDto) {
  return {
    ...user,
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    companyName: user.companyName,
    address: user.address,
    province: user.province,
    taxCode: user.taxCode,
    status: user.status,
    role: user.role,
  };
}

export function transformUserUpdateContactToLegacy(user: UserUpdateContactDto) {
  return {
    ...user,
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    companyName: user.companyName,
    address: user.address,
    province: user.province,
    taxCode: user.taxCode,
    deviceId: user.deviceId,
  };
}

export function transformUserUpdateDeviceIdToLegacy(user: UserUpdateDeviceIdDto) {
  return {
    ...user,
    id: user.id,
    deviceId: user.deviceId,
  };
}

export function transformUserUpdateGroupIdToLegacy(user: UserUpdateGroupIdDto) {
  return {
    ...user,
    id: user.id,
    groupId: user.groupId,
  };
}

export function transformUserUpdatePasswordToLegacy(user: UserUpdatePasswordDto) {
  return {
    ...user,
    id: user.id,
  };
}

export function transformUserUpdateRoleToLegacy(user: UserUpdateRoleDto) {
  return {
    ...user,
    id: user.id,
    role: user.role,
  };
}

export function transformUserUpdateStatusToLegacy(user: UserUpdateStatusDto) {
  return {
    ...user,
    id: user.id,
    status: user.status,
  };
}

// Category DTO transformers
export function transformCategoryResultToLegacy(category: Category) {
  return {
    ...category,
    id: category.id,
    name: category.name,
    tags: category.tags,
    parentId: category.parentId,
  };
}

// Product DTO transformers
export function transformProductResultToLegacy(product: Product) {
  return {
    ...product,
    id: product.id,
    name: product.name,
    description: product.description,
    preview: product.preview,
    categoryId: product.id,
    categoryName: product.name,
    price: product.price,
    publishedDate: product.publishedDate,
    type: product.type,
    thumbnail: product.thumbnail,
    duration: product.duration,
    tags: product.tags,
  };
}

// Group DTO transformers
export function transformGroupResultToLegacy(group: Group) {
  return {
    ...group,
    id: group.id,
    name: group.name,
    status: group.status,
    functions: group.functions,
  };
}

// Function DTO transformers
export function transformFunctionResultToLegacy(func: Function) {
  return {
    ...func,
    id: func.id,
    name: func.name,
    status: func.status,
    route: func.route,
    type: func.type,
    parentId: func.parentId,
    order: func.order,
    icon: func.icon,
  };
}

// Order DTO transformers
export function transformOrderResultToLegacy(order: Order) {
  return {
    ...order,
    id: order.id,
  };
} 