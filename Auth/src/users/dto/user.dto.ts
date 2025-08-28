import { IsString, IsEmail, IsOptional, IsEnum, IsArray, IsMongoId } from 'class-validator';

export class CreateUserDto {
  @IsString()
  username: string;

  @IsString()
  password: string;

  @IsEmail()
  email: string;

  @IsEnum(['active', 'inactive', 'suspended'])
  @IsOptional()
  status?: string;

  @IsArray()
  @IsMongoId({ each: true })
  @IsOptional()
  roles?: string[];
}

export class UpdateUserDto {
  @IsString()
  @IsOptional()
  username?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsEnum(['active', 'inactive', 'suspended'])
  @IsOptional()
  status?: string;
}

export class UserRoleDto {
  @IsArray()
  @IsMongoId({ each: true })
  roleIds: string[];
}
