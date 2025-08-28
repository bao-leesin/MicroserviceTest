import { IsString, IsOptional, IsEnum, IsObject, IsIP, IsMACAddress } from 'class-validator';
import { DeviceStatus, DeviceType } from '../schemas/device.schema';
import { PartialType } from '@nestjs/mapped-types';
import { CreateDeviceDto } from './create-device.dto';

export class UpdateDeviceDto extends PartialType(CreateDeviceDto) {
  @IsEnum(DeviceStatus)
  @IsOptional()
  status?: DeviceStatus;
}
