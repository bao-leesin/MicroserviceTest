// Utility functions and configurations for implementing filters across all pages
import { Status, UserRole, ProductType, FunctionsType, OrderStatus } from '@/common/constants';
import { convertEnumToOptions } from '@/utils/enumHelpers';
import { SelectOption } from '@/common/interface';

export interface FilterConfig {
  name: string;
  label: string;
  type: 'text' | 'select' | 'multiSelect' | 'number' | 'dateRange';
  options?: SelectOption[];
  placeholder?: string;
}

// Common filter configurations for each entity
export const getCommonFilterConfigs = () => {
  const statusOptions = convertEnumToOptions(Status);
  const userRoleOptions = convertEnumToOptions(UserRole);
  const productTypeOptions = convertEnumToOptions(ProductType);
  const functionTypeOptions = convertEnumToOptions(FunctionsType);
  const orderStatusOptions = convertEnumToOptions(OrderStatus);

  return {
    // User filters
    userFilters: [
      { name: 'userName', label: 'Tên người dùng', type: 'text' as const },
      { name: 'userEmail', label: 'Email', type: 'text' as const },
      { name: 'userPhone', label: 'Số điện thoại', type: 'text' as const },
      { name: 'userCompanyName', label: 'Tên công ty', type: 'text' as const },
      { name: 'userStatus', label: 'Trạng thái', type: 'select' as const, options: statusOptions },
      { name: 'userRole', label: 'Vai trò', type: 'select' as const, options: userRoleOptions },
      { name: 'userGroupId', label: 'Nhóm người dùng', type: 'select' as const },
      { name: 'userProvince', label: 'Tỉnh thành', type: 'select' as const },
    ],

    // Category filters
    categoryFilters: [
      { name: 'categoryId', label: 'Mã chuyên mục', type: 'text' as const },
      { name: 'categoryName', label: 'Tên chuyên mục', type: 'text' as const },
      { name: 'categoryStatus', label: 'Trạng thái', type: 'select' as const, options: statusOptions },
    ],

    // Product filters
    productFilters: [
      { name: 'productName', label: 'Tên sản phẩm', type: 'text' as const },
      { name: 'productDescription', label: 'Mô tả', type: 'text' as const },
      { name: 'productType', label: 'Loại sản phẩm', type: 'select' as const, options: productTypeOptions },
      { name: 'productStatus', label: 'Trạng thái', type: 'select' as const, options: statusOptions },
      { name: 'productCategoryId', label: 'Chuyên mục', type: 'select' as const },
      { name: 'minPrice', label: 'Giá từ', type: 'number' as const },
      { name: 'maxPrice', label: 'Giá đến', type: 'number' as const },
    ],

    // Group filters
    groupFilters: [
      { name: 'groupName', label: 'Tên nhóm', type: 'text' as const },
      { name: 'groupStatus', label: 'Trạng thái', type: 'select' as const, options: statusOptions },
      { name: 'groupFunctions', label: 'Chức năng', type: 'multiSelect' as const },
    ],

    // Function filters
    functionFilters: [
      { name: 'functionName', label: 'Tên chức năng', type: 'text' as const },
      { name: 'functionStatus', label: 'Trạng thái', type: 'select' as const, options: statusOptions },
      { name: 'functionType', label: 'Loại chức năng', type: 'select' as const, options: functionTypeOptions },
    ],

    // Partner filters
    partnerFilters: [
      { name: 'partnerName', label: 'Tên đối tác', type: 'text' as const },
      { name: 'partnerEmail', label: 'Email', type: 'text' as const },
      { name: 'partnerPhone', label: 'Số điện thoại', type: 'text' as const },
      { name: 'partnerAddress', label: 'Địa chỉ', type: 'text' as const },
    ],

    // Order filters
    orderFilters: [
      { name: 'userId', label: 'Người dùng', type: 'select' as const },
      { name: 'status', label: 'Trạng thái', type: 'select' as const, options: orderStatusOptions },
      { name: 'createdFrom', label: 'Từ ngày tạo', type: 'dateRange' as const },
      { name: 'createdTo', label: 'Đến ngày tạo', type: 'dateRange' as const },
    ],
  };
};

// Helper function to add dynamic options to filter configs
export const enhanceFiltersWithOptions = (
  baseFilters: FilterConfig[],
  dynamicOptions: Record<string, SelectOption[]>
): FilterConfig[] => {
  return baseFilters.map(filter => {
    if (filter.name in dynamicOptions) {
      return { ...filter, options: dynamicOptions[filter.name] };
    }
    return filter;
  });
};
