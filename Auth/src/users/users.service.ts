import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from './schemas/user.schema';
import { CreateUserDto, UpdateUserDto, UserRoleDto } from './dto/user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async findById(id: string): Promise<UserDocument> {
    const user = await this.userModel.findById(id).populate('roles').exec();
    
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    
    return user;
  }

  async findByUsername(username: string): Promise<UserDocument> {
    return this.userModel.findOne({ username }).populate('roles').exec();
  }

  async findByEmail(email: string): Promise<UserDocument> {
    return this.userModel.findOne({ email }).populate('roles').exec();
  }

  async findByUsernameOrEmail(username: string, email: string): Promise<UserDocument> {
    return this.userModel.findOne({
      $or: [{ username }, { email }],
    }).exec();
  }

  async findByRefreshToken(userId: string, refreshToken: string): Promise<UserDocument> {
    return this.userModel.findOne({
      _id: userId,
      refreshToken,
    }).populate('roles').exec();
  }

  async create(createUserDto: CreateUserDto): Promise<UserDocument> {
    // Hash password
    const passwordHash = await bcrypt.hash(createUserDto.password, 10);
    
    // Create new user
    const newUser = new this.userModel({
      username: createUserDto.username,
      passwordHash,
      email: createUserDto.email,
      status: createUserDto.status || 'active',
      roles: createUserDto.roles || [],
    });
    
    return newUser.save();
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<UserDocument> {
    const user = await this.findById(id);
    
    // Update fields if provided
    if (updateUserDto.username) {
      // Check if username is already taken
      const existingUser = await this.findByUsername(updateUserDto.username);
      if (existingUser && existingUser._id.toString() !== id) {
        throw new BadRequestException('Username already exists');
      }
      user.username = updateUserDto.username;
    }
    
    if (updateUserDto.email) {
      // Check if email is already taken
      const existingUser = await this.findByEmail(updateUserDto.email);
      if (existingUser && existingUser._id.toString() !== id) {
        throw new BadRequestException('Email already exists');
      }
      user.email = updateUserDto.email;
    }
    
    if (updateUserDto.status) {
      user.status = updateUserDto.status;
    }
    
    return user.save();
  }

  async delete(id: string): Promise<UserDocument> {
    // In a real application, consider soft deletes instead
    const user = await this.findById(id);
    
    // Set status to inactive instead of deleting
    user.status = 'inactive';
    return user.save();
    
    // Alternatively, for true deletion:
    // return this.userModel.findByIdAndDelete(id).exec();
  }

  async findAll(): Promise<UserDocument[]> {
    return this.userModel.find().populate('roles').exec();
  }

  async updatePassword(id: string, newPassword: string): Promise<UserDocument> {
    const user = await this.findById(id);
    
    // Hash new password
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    
    // Clear refresh token to log out of all devices
    user.refreshToken = null;
    
    return user.save();
  }

  async setRefreshToken(userId: string, refreshToken: string): Promise<UserDocument> {
    const user = await this.findById(userId);
    user.refreshToken = refreshToken;
    return user.save();
  }

  async clearRefreshToken(userId: string): Promise<UserDocument> {
    const user = await this.findById(userId);
    user.refreshToken = null;
    return user.save();
  }

  async assignRoles(userId: string, userRoleDto: UserRoleDto): Promise<UserDocument> {
    const user = await this.findById(userId);
    
    // Set roles (replaces existing roles)
    // Cast as any to avoid TypeScript errors with the Role[] type
    user.roles = userRoleDto.roleIds as any;
    
    return user.save();
  }

  async removeRole(userId: string, roleId: string): Promise<UserDocument> {
    const user = await this.findById(userId);
    
    // Filter out the role to remove
    user.roles = user.roles.filter(
      role => role.toString() !== roleId
    );
    
    return user.save();
  }
}
