import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateProjectDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsString()
  @IsOptional()
  description?: string;
}

export interface ProjectResponseDto {
  id: string;
  name: string;
  description?: string | null;
  tenantId: string;
  createdAt: Date;
  updatedAt: Date;
}
