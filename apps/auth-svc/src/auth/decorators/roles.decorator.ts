import { SetMetadata } from '@nestjs/common';

export enum Role {
  OWNER = 'owner',
  ADMIN = 'admin',
  MEMBER = 'member',
}

export const ROLES_KEY = 'roles';

// Usage: @Roles(Role.OWNER, Role.ADMIN)
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);