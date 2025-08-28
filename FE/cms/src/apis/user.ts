// src/apis/userApi.ts
import axios from '@/config/axios';
import {
  AuthenticationUserDto,
  GetUsersRequest,
  UserCreateDto,
  UserRegisterDto,
  UserUpdateContactDto,
  UserUpdateDeviceIdDto,
  UserUpdateGroupIdDto,
  UserUpdatePasswordDto,
  UserUpdateRoleDto,
  UserUpdateStatusDto
} from '@/models/user';

const base = '/api/users';

export const userApi = {
  createUser: (payload: UserCreateDto) => axios.post(`${base}`, payload),
  authenticate: (payload: AuthenticationUserDto) => axios.post(`${base}/authenticate`, payload),
  register: (payload: UserRegisterDto) => axios.post(`${base}/register`, payload),
  updatePassword: (id: number, payload: UserUpdatePasswordDto) => axios.patch(`${base}/${id}/password`, payload),
  updateDeviceId: (id: number, payload: UserUpdateDeviceIdDto) => axios.patch(`${base}/${id}/device`, payload),
  updateStatus: (id: number, payload: UserUpdateStatusDto) => axios.patch(`${base}/${id}/status`, payload),
  updateGroupId: (id: number, payload: UserUpdateGroupIdDto) => axios.patch(`${base}/${id}/group`, payload),
  updateContact: (id: number, payload: UserUpdateContactDto) => axios.patch(`${base}/${id}/contact`, payload),
  updateRole: (id: number, payload: UserUpdateRoleDto) => axios.patch(`${base}/${id}/role`, payload),
  deleteUser: (id: number) => axios.delete(`${base}/${id}`),
  getUserById: (id: number) => axios.get(`${base}/${id}`),
  getUsers: (params: GetUsersRequest) => axios.get(`${base}`, { params }),
  searchUsers: (params: GetUsersRequest) => axios.get(`${base}`, { params }),
  getCurrentUser: () => axios.get(`${base}/me`),
};
