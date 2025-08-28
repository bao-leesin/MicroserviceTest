import { IsString, IsArray, IsObject, IsOptional, IsNumber, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class PlaylistItemDto {
  @IsString()
  id: string;

  @IsString()
  type: string;

  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  url?: string;

  @IsNumber()
  @IsOptional()
  duration?: number;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class CreatePlaylistDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  assignedDevices?: string[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PlaylistItemDto)
  items: PlaylistItemDto[];

  @IsObject()
  @IsOptional()
  settings?: Record<string, any>;
}
