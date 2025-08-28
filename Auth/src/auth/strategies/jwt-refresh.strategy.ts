import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../../users/users.service';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
  ) {
    const publicKeyPath = configService.get<string>('JWT_PUBLIC_KEY_PATH');
    const sharedSecret = configService.get<string>('JWT_SECRET');

    let secretOrKey: Buffer | string;
    let algorithms: Array<'RS256' | 'HS256'>;

    if (publicKeyPath) {
      secretOrKey = fs.readFileSync(path.resolve(process.cwd(), publicKeyPath));
      algorithms = ['RS256'];
    } else if (sharedSecret) {
      secretOrKey = sharedSecret;
      algorithms = ['HS256'];
    } else {
      throw new Error('Missing JWT configuration. Set JWT_PUBLIC_KEY_PATH for RS256 or JWT_SECRET for HS256.');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey,
      algorithms,
      passReqToCallback: false, // Set to false to avoid type issues
    });
  }

  async validate(payload: any) {
    // Find user by ID from payload
    const user = await this.usersService.findById(payload.sub);
    
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    
    // Check if user has a refresh token (would need to be validated elsewhere)
    if (!user.refreshToken) {
      throw new UnauthorizedException('No refresh token found');
    }
    
    return user;
  }
}
