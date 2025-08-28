import { Identifiable, GetRequest } from './common';

export interface Partner extends Identifiable {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  response?: string;
  authConfig?: PartnerAuthConfigDto;
  apiConfig?: PartnerApiConfigDto;
  fieldMappings?: PartnerFieldMappingDto;
  createdDate?: string;
  lastSyncDate?: string;
  syncStatus?: string;
}

export interface PartnerAuthConfigDto extends Identifiable {
  authType?: string;
  authApiLink?: string;
  authMethod?: string;
  authHeaders?: string;
  authParams?: string;
  username?: string;
  password?: string;
  apiKey?: string;
  clientId?: string;
  clientSecret?: string;
  tokenResponsePath?: string;
  tokenExpiryPath?: string;
  refreshTokenPath?: string;
  tokenPrefix?: string;
  partnerId?: number;
  partner?: Partner;
}

export interface PartnerApiConfigDto extends Identifiable {
  apiLink?: string;
  apiMethod?: string;
  apiHeaders?: string;
  apiParams?: string;
  requireAuth?: boolean;
  authHeaderName?: string;
  partnerId?: number;
  partner?: Partner;
}

export interface PartnerFieldMappingDto extends Identifiable {
  productId?: number;
  productName?: string;
  productDescription?: string;
  productPreview?: string;
  productType?: string;
  productDuration?: string;
  productPrice?: string;
  productPublishedDate?: string;
  partnerId?: number;
  partner?: Partner;
}

export interface CreatePartnerDto {
  id?: number;
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  response?: string;
}

export interface UpdatePartnerDto extends Identifiable {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  response?: string;
}

export interface GetPartnerRequest extends GetRequest {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
}

export interface SyncPartnerDataRequest extends Identifiable {
  forceRefresh?: boolean;
  maxItems?: number;
}

export interface TestPartnerConnectionRequest extends Identifiable {
  testAuthOnly?: boolean;
}
