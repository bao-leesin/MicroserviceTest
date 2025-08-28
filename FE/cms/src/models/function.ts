import { Status } from "@/common/constants";
import { Identifiable, GetRequest } from './common';

export interface Function extends Identifiable {
  name?: string;
  parentId?: number;
  parent?: Function;
  children?: Function[];
  status: Status;
  route?: string;
  type: FunctionType;
  order: number;
  icon?: string;
}

export enum FunctionType {
  Type1 = 'Type1',
  Type2 = 'Type2',
}

// Legacy DTOs for API compatibility
export interface CreateFunctionDto {
  id?: number;
  name?: string;
  parentId?: number;
  status: Status;
  route?: string;
  type: FunctionType;
  order: number;
  icon?: string;
}

export interface UpdateFunctionDto extends Identifiable {
  name?: string;
  parentId?: number;
  status?: Status;
  route?: string;
  type?: FunctionType;
  order?: number;
  icon?: string;
}

export type DeleteFunctionDto = Identifiable;

export interface GetFunctionRequest extends GetRequest {
  name?: string;
  status?: Status;
  type?: FunctionType;
  parentId?: number;
}
