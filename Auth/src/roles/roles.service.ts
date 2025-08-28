import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Role, RoleDocument } from './schemas/role.schema';
import { CreateRoleDto, UpdateRoleDto } from './dto/role.dto';

@Injectable()
export class RolesService {
  constructor(
    @InjectModel(Role.name) private roleModel: Model<RoleDocument>,
  ) {}

  async findById(id: string): Promise<RoleDocument> {
    const role = await this.roleModel.findById(id).exec();
    
    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }
    
    return role;
  }

  async findByName(name: string): Promise<RoleDocument> {
    return this.roleModel.findOne({ name }).exec();
  }

  async create(createRoleDto: CreateRoleDto): Promise<RoleDocument> {
    // Check if role with the same name already exists
    const existingRole = await this.findByName(createRoleDto.name);
    
    if (existingRole) {
      throw new BadRequestException(`Role with name ${createRoleDto.name} already exists`);
    }
    
    // Create new role
    const newRole = new this.roleModel(createRoleDto);
    return newRole.save();
  }

  async update(id: string, updateRoleDto: UpdateRoleDto): Promise<RoleDocument> {
    const role = await this.findById(id);
    
    // Check if name is being changed and if it already exists
    if (updateRoleDto.name && updateRoleDto.name !== role.name) {
      const existingRole = await this.findByName(updateRoleDto.name);
      
      if (existingRole) {
        throw new BadRequestException(`Role with name ${updateRoleDto.name} already exists`);
      }
      
      role.name = updateRoleDto.name;
    }
    
    // Update description if provided
    if (updateRoleDto.description !== undefined) {
      role.description = updateRoleDto.description;
    }
    
    // Update permissions if provided
    if (updateRoleDto.permissions !== undefined) {
      role.permissions = updateRoleDto.permissions;
    }
    
    return role.save();
  }

  async delete(id: string): Promise<RoleDocument> {
    const role = await this.findById(id);
    
    // Here you might want to check if role is used by any users
    // and prevent deletion if it is
    
    return this.roleModel.findByIdAndDelete(id).exec();
  }

  async findAll(): Promise<RoleDocument[]> {
    return this.roleModel.find().exec();
  }
}
