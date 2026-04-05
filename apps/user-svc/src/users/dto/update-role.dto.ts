import { IsEnum } from 'class-validator';

enum Role {
  ADMIN = 'admin',
  MEMBER = 'member',
}

export class UpdateRoleDto {
  @IsEnum(Role)
  role!: Role;
}
