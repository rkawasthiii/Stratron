// JWT payload stored inside access tokens.
export interface JwtPayload {
  sub: string;
  email: string;
  tenantId: string;
  tenantSlug: string;
  role: string;
  iat?: number;
  exp?: number;
}

export interface TenantInfo {
  id: string;
  slug: string;
  name: string;
  plan: TenantPlan;
  status: TenantStatus;
}

export interface AuthenticatedUser extends JwtPayload {}

export interface RequestContextHeaders {
  'x-request-id'?: string;
  'x-tenant-id'?: string;
  'x-tenant-slug'?: string;
  'x-tenant-plan'?: string;
  'x-tenant-name'?: string;
  'x-user-id'?: string;
  'x-user-role'?: string;
  'x-user-email'?: string;
}

export interface ProjectRecord {
  id: string;
  name: string;
  description?: string | null;
  tenantId: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum Role {
  OWNER = 'owner',
  ADMIN = 'admin',
  MEMBER = 'member',
}

export enum TenantPlan {
  FREE = 'free',
  PRO = 'pro',
  ENTERPRISE = 'enterprise',
}

export enum TenantStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  DELETED = 'deleted',
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
  statusCode: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}
