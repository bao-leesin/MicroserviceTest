import { Status } from "@/common/constants";
import { Function } from "./function";
import { Identifiable, GetRequest } from './common';

export interface Group extends Identifiable {
  name?: string;
  status: Status;
  functions?: GroupFunction[];
}

export interface GroupFunction {
  groupId: number;
  group?: Group;
  functionId: number;
  function?: Function;
}

export interface CreateGroupDto {
  id?: number;
  name?: string;
  status: Status;
  functions: number[];
}

// Legacy DTOs for API compatibility
export interface UpdateGroupNameDto extends Identifiable {
  name: string;
}

export interface UpdateGroupFunctionsDto extends Identifiable {
  functions: number[];
}

export interface UpdateGroupStatusDto extends Identifiable {
  status: Status;
}

export interface GetGroupRequest extends GetRequest {
  name?: string;
  status?: Status;
}