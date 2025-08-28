import { Controller, Get } from '@nestjs/common';
import { Roles } from '../../auth/decorators/roles.decorator';

// These would typically come from a database or config
const AVAILABLE_PERMISSIONS = [
  // User management permissions
  'create:users',
  'read:users',
  'update:users',
  'delete:users',
  
  // Role management permissions
  'create:roles',
  'read:roles',
  'update:roles',
  'delete:roles',
  'assign:roles',
  
  // Content permissions (example)
  'create:content',
  'read:content',
  'update:content',
  'delete:content',
  'publish:content',
  
  // Device permissions (example)
  'create:devices',
  'read:devices',
  'update:devices',
  'delete:devices',
  'manage:devices',
];

@Controller('permissions')
export class PermissionsController {
  @Get()
  @Roles('admin')
  findAll() {
    return {
      permissions: AVAILABLE_PERMISSIONS,
    };
  }
}
