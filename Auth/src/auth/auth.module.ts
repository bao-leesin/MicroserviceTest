import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';

import { User, UserSchema } from '../users/schemas/user.schema';
import { RevokedToken, RevokedTokenSchema } from './schemas/revoked-token.schema';
import { AuthService } from './auth.service';
import { AuthController } from './controllers/auth.controller';
import { LocalStrategy } from './strategies/local.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { UsersModule } from '../users/users.module';
import { LoggerModule } from '../logger/logger.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: RevokedToken.name, schema: RevokedTokenSchema },
    ]),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const privateKeyPath = configService.get<string>('JWT_PRIVATE_KEY_PATH');
        const sharedSecret = configService.get<string>('JWT_SECRET');

        if (privateKeyPath) {
          return {
            secret: require('fs').readFileSync(require('path').resolve(process.cwd(), privateKeyPath)),
            signOptions: {
              expiresIn: configService.get<string>('JWT_ACCESS_EXPIRATION'),
              algorithm: 'RS256' as const,
            },
          };
        }

        if (sharedSecret) {
          return {
            secret: sharedSecret,
            signOptions: {
              expiresIn: configService.get<string>('JWT_ACCESS_EXPIRATION'),
              algorithm: 'HS256' as const,
            },
          };
        }

        throw new Error('Missing JWT configuration. Set JWT_PRIVATE_KEY_PATH for RS256 or JWT_SECRET for HS256.');
      },
    }),
    UsersModule,
    LoggerModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    LocalStrategy,
    JwtStrategy,
    JwtRefreshStrategy,
  ],
  exports: [AuthService],
})
export class AuthModule {}
