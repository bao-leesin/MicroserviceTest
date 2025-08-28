import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { UsersService } from '../users.service';
import { CreateUserDto, UpdateUserDto, UserRoleDto } from '../dto/user.dto';
import { Roles } from '../../auth/decorators/roles.decorator';

@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get()
  @Roles('admin')
  async findAll() {
    const users = await this.usersService.findAll();
    return users.map(user => {
      const { passwordHash, refreshToken, ...result } = user.toObject();
      return result;
    });
  }

  @Get(':id')
  @Roles('admin')
  async findOne(@Param('id') id: string) {
    const user = await this.usersService.findById(id);
    const { passwordHash, refreshToken, ...result } = user.toObject();
    return result;
  }

  @Post()
  @Roles('admin')
  async create(@Body() createUserDto: CreateUserDto) {
    const user = await this.usersService.create(createUserDto);
    const { passwordHash, refreshToken, ...result } = user.toObject();
    return result;
  }

  @Put(':id')
  @Roles('admin')
  async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    const user = await this.usersService.update(id, updateUserDto);
    const { passwordHash, refreshToken, ...result } = user.toObject();
    return result;
  }

  @Delete(':id')
  @Roles('admin')
  async remove(@Param('id') id: string) {
    const user = await this.usersService.delete(id);
    const { passwordHash, refreshToken, ...result } = user.toObject();
    return result;
  }

  @Post(':id/roles')
  @Roles('admin')
  async assignRoles(@Param('id') id: string, @Body() userRoleDto: UserRoleDto) {
    const user = await this.usersService.assignRoles(id, userRoleDto);
    const { passwordHash, refreshToken, ...result } = user.toObject();
    return result;
  }

  @Delete(':id/roles/:roleId')
  @Roles('admin')
  async removeRole(@Param('id') id: string, @Param('roleId') roleId: string) {
    const user = await this.usersService.removeRole(id, roleId);
    const { passwordHash, refreshToken, ...result } = user.toObject();
    return result;
  }
}
