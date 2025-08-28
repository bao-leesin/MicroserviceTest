import { Module } from '@nestjs/common';
import { PermissionsController } from './controllers/permissions.controller';

@Module({
  controllers: [PermissionsController],
})
export class PermissionsModule {}
