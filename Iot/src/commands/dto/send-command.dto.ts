import { IsNotEmpty, IsString, IsObject, IsOptional } from 'class-validator';

export class SendCommandDto {
  @IsNotEmpty()
  @IsString()
  type: string;

  @IsObject()
  payload: Record<string, any>;

  @IsOptional()
  @IsString()
  correlation?: string;
}
