import { IsEmail, IsEnum, IsOptional } from 'class-validator';

enum Role {
  ADMIN = 'admin',
  MEMBER = 'member',
}

export class InviteUserDto {
  @IsEmail()
  email!: string;

  @IsEnum(Role)
  @IsOptional()
  role?: Role = Role.MEMBER;
}
