import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';
import * as fs from 'fs';
import * as path from 'path';
import { LoginDto, RegisterDto, RefreshTokenDto, ChangePasswordDto, ForgotPasswordDto, ResetPasswordDto } from './dto/auth.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RevokedToken, RevokedTokenDocument } from './schemas/revoked-token.schema';

@Injectable()
export class AuthService {
  // Supports both RS256 (PEM key) and HS256 (shared secret)
  private readonly jwtSecretOrKey: Buffer | string;
  private readonly jwtAlgorithm: 'RS256' | 'HS256';

  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
    @InjectModel(RevokedToken.name) private revokedTokenModel: Model<RevokedTokenDocument>,
  ) {
    // Load JWT configuration. Prefer RS256 via key file, else HS256 via shared secret.
    const privateKeyPath = this.configService.get<string>('JWT_PRIVATE_KEY_PATH');
    const sharedSecret = this.configService.get<string>('JWT_SECRET');

    if (privateKeyPath && privateKeyPath.trim() !== '') {
      const resolved = path.resolve(process.cwd(), privateKeyPath);
      this.jwtSecretOrKey = fs.readFileSync(resolved);
      this.jwtAlgorithm = 'RS256';
    } else if (sharedSecret) {
      this.jwtSecretOrKey = sharedSecret;
      this.jwtAlgorithm = 'HS256';
    } else {
      throw new Error('Missing JWT configuration. Set JWT_PRIVATE_KEY_PATH for RS256 or JWT_SECRET for HS256.');
    }
  }

  async validateUser(username: string, password: string): Promise<any> {
    // Find user by username or email
    const user = await this.usersService.findByUsername(username);
    
    if (!user) {
      return null;
    }
    
    // Check if user is active
    if (user.status !== 'active') {
      throw new UnauthorizedException('User account is not active');
    }
    
    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    
    if (!isPasswordValid) {
      return null;
    }
    
    // Return user without password
    const { passwordHash, ...result } = user.toObject();
    return result;
  }

  async login(loginDto: LoginDto) {
    // Validate user credentials
    const user = await this.validateUser(loginDto.username, loginDto.password);
    
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    
    // Generate tokens
    const tokens = await this.generateTokens(user);
    
    // Store refresh token in user record
    await this.usersService.setRefreshToken(user._id, tokens.refreshToken);
    
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        roles: user.roles,
      },
    };
  }

  async register(registerDto: RegisterDto) {
    // Check if username or email already exists
    const existingUser = await this.usersService.findByUsernameOrEmail(
      registerDto.username,
      registerDto.email,
    );
    
    if (existingUser) {
      throw new BadRequestException('Username or email already exists');
    }
    
    // Create new user
    const user = await this.usersService.create({
      username: registerDto.username,
      password: registerDto.password, // Will be hashed in the service
      email: registerDto.email,
    });
    
    // Generate tokens
    const tokens = await this.generateTokens(user);
    
    // Store refresh token in user record
    await this.usersService.setRefreshToken(user._id, tokens.refreshToken);
    
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        roles: user.roles,
      },
    };
  }

  async logout(userId: string, refreshToken: string) {
    // Revoke refresh token
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // Match refresh token expiry
    
    await this.revokedTokenModel.create({
      token: refreshToken,
      expiresAt,
    });
    
    // Clear refresh token from user
    await this.usersService.clearRefreshToken(userId);
    
    return { success: true };
  }

  async refreshTokens(refreshTokenDto: RefreshTokenDto) {
    try {
      // Verify the refresh token (will throw if invalid)
      const payload = this.jwtService.verify(refreshTokenDto.refreshToken, {
        secret: this.jwtSecretOrKey as any,
        algorithms: [this.jwtAlgorithm],
      });
      
      // Check if token is revoked
      const isRevoked = await this.revokedTokenModel.exists({ token: refreshTokenDto.refreshToken });
      
      if (isRevoked) {
        throw new UnauthorizedException('Refresh token has been revoked');
      }
      
      // Get user
      const user = await this.usersService.findById(payload.sub);
      
      if (!user) {
        throw new UnauthorizedException('User not found');
      }
      
      // Verify that the refresh token matches what we have stored
      if (user.refreshToken !== refreshTokenDto.refreshToken) {
        throw new UnauthorizedException('Invalid refresh token');
      }
      
      // Generate new tokens
      const tokens = await this.generateTokens(user);
      
      // Update refresh token in database
      await this.usersService.setRefreshToken(user._id, tokens.refreshToken);
      
      // Revoke old refresh token
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);
      
      await this.revokedTokenModel.create({
        token: refreshTokenDto.refreshToken,
        expiresAt,
      });
      
      return {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async changePassword(userId: string, changePasswordDto: ChangePasswordDto) {
    // Get user
    const user = await this.usersService.findById(userId);
    
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    
    // Verify current password
    const isPasswordValid = await bcrypt.compare(
      changePasswordDto.currentPassword,
      user.passwordHash,
    );
    
    if (!isPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    
    // Update password
    await this.usersService.updatePassword(userId, changePasswordDto.newPassword);
    
    return { success: true };
  }

  async forgotPassword(forgotPasswordDto: ForgotPasswordDto) {
    // This would typically send an email with a password reset link
    // For this example, we'll just generate a token
    
    const user = await this.usersService.findByEmail(forgotPasswordDto.email);
    
    if (!user) {
      // Don't reveal if email exists or not
      return { success: true };
    }
    
    // Generate a reset token (would be sent via email in a real app)
    const resetToken = this.jwtService.sign(
      { sub: user._id, type: 'password-reset' },
      {
  secret: this.jwtSecretOrKey as any,
  algorithm: this.jwtAlgorithm,
        expiresIn: '1h', // Short expiry for security
      },
    );
    
    // In a real application, send email with reset link
    // For now, just return the token (not secure for production)
    return { 
      success: true,
      // Only include this in development
      resetToken,
    };
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    try {
      // Verify reset token
      const payload = this.jwtService.verify(resetPasswordDto.token, {
        secret: this.jwtSecretOrKey as any,
        algorithms: [this.jwtAlgorithm],
      });
      
      if (payload.type !== 'password-reset') {
        throw new UnauthorizedException('Invalid reset token');
      }
      
      // Update password
      await this.usersService.updatePassword(
        payload.sub,
        resetPasswordDto.newPassword,
      );
      
      return { success: true };
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired reset token');
    }
  }

  private async generateTokens(user: any) {
    const payload = { 
      sub: user._id, 
      username: user.username,
      roles: user.roles?.map(role => typeof role === 'string' ? role : role.name),
    };
    
    // Generate access token
    const accessToken = this.jwtService.sign(payload, {
      secret: this.jwtSecretOrKey as any,
      algorithm: this.jwtAlgorithm,
      expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRATION'),
    });
    
    // Generate refresh token
    const refreshToken = this.jwtService.sign(payload, {
      secret: this.jwtSecretOrKey as any,
      algorithm: this.jwtAlgorithm,
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRATION'),
    });
    
    return {
      accessToken,
      refreshToken,
    };
  }
}
