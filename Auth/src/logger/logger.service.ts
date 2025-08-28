import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import * as winston from 'winston';

@Injectable()
export class LoggerService implements NestLoggerService {
  private logger: winston.Logger;

  constructor() {
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json(),
      ),
      defaultMeta: { service: 'auth-service' },
      transports: [
        // Console transport
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple(),
          ),
        }),
        // File transport for errors
        new winston.transports.File({
          filename: 'logs/error.log',
          level: 'error',
        }),
        // File transport for all logs
        new winston.transports.File({
          filename: 'logs/combined.log',
        }),
      ],
    });
  }

  log(message: string, context?: string) {
    this.logger.info(message, { context });
  }

  error(message: string, trace?: string, context?: string) {
    this.logger.error(message, { trace, context });
  }

  warn(message: string, context?: string) {
    this.logger.warn(message, { context });
  }

  debug(message: string, context?: string) {
    this.logger.debug(message, { context });
  }

  verbose(message: string, context?: string) {
    this.logger.verbose(message, { context });
  }

  // Audit logging specific methods
  auditLog(action: string, userId: string, resource: string, resourceId?: string, details?: any) {
    this.logger.info('AUDIT', {
      action,
      userId,
      resource,
      resourceId,
      details,
      timestamp: new Date().toISOString(),
    });
  }

  logLogin(userId: string, username: string, success: boolean, ip?: string) {
    this.auditLog(
      success ? 'login_success' : 'login_failure',
      userId || 'anonymous',
      'user',
      userId,
      { username, ip },
    );
  }

  logLogout(userId: string, username: string) {
    this.auditLog(
      'logout',
      userId,
      'user',
      userId,
      { username },
    );
  }

  logRoleChange(actorId: string, targetUserId: string, roles: string[], action: 'assign' | 'remove') {
    this.auditLog(
      `role_${action}`,
      actorId,
      'user',
      targetUserId,
      { roles },
    );
  }

  logUserStatusChange(actorId: string, targetUserId: string, oldStatus: string, newStatus: string) {
    this.auditLog(
      'user_status_change',
      actorId,
      'user',
      targetUserId,
      { oldStatus, newStatus },
    );
  }
}
