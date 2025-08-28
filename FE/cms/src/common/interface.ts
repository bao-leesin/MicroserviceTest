export interface SelectOption {
  label: string;
  value: string | number; // Support both string and number values
}

export interface ApiResponse<T = unknown> {
  status: number; // -1: thất bại; 1: thành công; 0: Kết quả rỗng
  message: string; // Mô tả
  data: T; // Dữ liệu trả về
}