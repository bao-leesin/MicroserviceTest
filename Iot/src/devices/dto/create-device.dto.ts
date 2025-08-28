import { IsString, IsOptional, IsEnum, IsObject, IsIP, IsMACAddress } from 'class-validator';
import { DeviceType } from '../schemas/device.schema';

export class CreateDeviceDto {
  @IsString()
  @IsOptional()
  deviceId?: string;
  
  @IsString()
  name: string;
  
  @IsEnum(DeviceType)
  @IsOptional()
  type?: DeviceType;
  
  @IsString()
  @IsOptional()
  model?: string;
  
  @IsString()
  @IsOptional()
  firmwareVersion?: string;
  
  @IsIP()
  @IsOptional()
  ipAddress?: string;
  
  @IsMACAddress()
  @IsOptional()
  macAddress?: string;
  
  @IsObject()
  @IsOptional()
  capabilities?: Record<string, any>;
  
  @IsObject()
  @IsOptional()
  config?: Record<string, any>;
  
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
