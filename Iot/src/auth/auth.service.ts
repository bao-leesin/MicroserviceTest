import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument, UserRole } from './schemas/user.schema';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { DevicesService } from '../devices/devices.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
    private devicesService: DevicesService,
  ) {}

  async validateUser(username: string, password: string): Promise<any> {
    const user = await this.userModel.findOne({ username }).exec();
    
    if (user && await bcrypt.compare(password, user.password)) {
      const { password, ...result } = user.toObject();
      return result;
    }
    
    return null;
  }

  async login(user: any) {
    const payload = {
      username: user.username,
      sub: user._id,
      roles: user.roles,
      deviceAccess: user.deviceAccess,
    };
    
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        roles: user.roles,
      },
    };
  }

  async register(createUserDto: CreateUserDto): Promise<User> {
    // Check if user exists
    const existingUser = await this.userModel.findOne({ username: createUserDto.username }).exec();
    
    if (existingUser) {
      throw new UnauthorizedException('Username already exists');
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);
    
    // Create new user
    const newUser = new this.userModel({
      ...createUserDto,
      password: hashedPassword,
      roles: ['user'], // Default role
    });
    
    return newUser.save();
  }

  async validateDeviceToken(token: string): Promise<{ isValid: boolean; deviceId?: string; reason?: string }> {
    try {
      // Check if token has deviceId:token format
      if (token.includes(':')) {
        const [deviceId, deviceToken] = token.split(':');
        
        if (!deviceId || !deviceToken) {
          return { isValid: false, reason: 'Invalid token format' };
        }
        
        // Validate with device service
        const isValid = await this.devicesService.validateDeviceToken(deviceId, deviceToken);
        
        if (!isValid) {
          return { isValid: false, reason: 'Invalid device credentials' };
        }
        
        return { isValid: true, deviceId };
      } 
      // Assume JWT token for user access
      else {
        try {
          const payload = this.jwtService.verify(token);
          
          if (!payload || !payload.sub) {
            return { isValid: false, reason: 'Invalid JWT token' };
          }
          
          return { isValid: true };
        } catch (error) {
          return { isValid: false, reason: 'JWT validation error' };
        }
      }
    } catch (error) {
      this.logger.error(`Device token validation error: ${error.message}`);
      return { isValid: false, reason: 'Internal validation error' };
    }
  }

  async getUserDeviceAccess(userId: string): Promise<string[]> {
    const user = await this.userModel.findById(userId).exec();
    
    if (!user) {
      return [];
    }
    
    // Return list of devices this user has access to
    return user.deviceAccess || [];
  }

  async checkUserDeviceAccess(userId: string, deviceId: string): Promise<boolean> {
    const user = await this.userModel.findById(userId).exec();
    
    if (!user) {
      return false;
    }
    
    // Check if user has admin role (full access to all devices)
    if (user.roles && user.roles.includes(UserRole.ADMIN)) {
      return true;
    }
    
    // Check if device is in user's access list
    return user.deviceAccess && user.deviceAccess.includes(deviceId);
  }
}
