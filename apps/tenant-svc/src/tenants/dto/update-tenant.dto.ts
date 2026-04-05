import { IsString, IsOptional, IsEnum } from 'class-validator';

enum TenantPlan {
  FREE = 'free',
  PRO = 'pro',
  ENTERPRISE = 'enterprise',
}

enum TenantStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
}

export class UpdateTenantDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsEnum(TenantPlan)
  @IsOptional()
  plan?: TenantPlan;

  @IsEnum(TenantStatus)
  @IsOptional()
  status?: TenantStatus;
}