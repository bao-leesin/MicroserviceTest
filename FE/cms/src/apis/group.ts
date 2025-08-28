// src/apis/group.ts
import axios from '@/config/axios';
import {
  CreateGroupDto,
  UpdateGroupNameDto,
  UpdateGroupFunctionsDto,
  UpdateGroupStatusDto,
  GetGroupRequest,
} from '@/models/group';

const base = '/api/groups';

export const groupApi = {
  createGroup: (payload: CreateGroupDto) => axios.post(`${base}`, payload),
  updateGroup: (id: string, payload: UpdateGroupNameDto) => axios.put(`${base}/${id}`, payload),
  updateGroupFunctions: (id: string, payload: UpdateGroupFunctionsDto) => axios.patch(`${base}/${id}/functions`, payload),
  updateGroupStatus: (id: string, payload: UpdateGroupStatusDto) => axios.patch(`${base}/${id}/status`, payload),
  deleteGroup: (id: string) => axios.delete(`${base}/${id}`),
  getGroupById: (id: string) => axios.get(`${base}/${id}`),
  searchGroups: (params: GetGroupRequest) => axios.get(`${base}`, { params }),
};