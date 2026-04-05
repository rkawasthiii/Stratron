export const KAFKA_TOPICS = {
  TENANT_CREATED: 'tenant.created',
  TENANT_UPDATED: 'tenant.updated',
  TENANT_DELETED: 'tenant.deleted',
  USER_INVITED: 'user.invited',
  USER_ROLE_CHANGED: 'user.role_changed',
  USER_REMOVED: 'user.removed',
  INVOICE_PAID: 'invoice.paid',
  SUBSCRIPTION_CANCELLED: 'subscription.cancelled',
} as const;

export const SERVICE_PORTS = {
  GATEWAY: 3000,
  AUTH: 3001,
  TENANT: 3002,
  USER: 3003,
  BILLING: 3004,
  NOTIFICATION: 3005,
} as const;

export const SERVICE_NAMES = {
  GATEWAY: 'gateway',
  AUTH: 'auth-svc',
  TENANT: 'tenant-svc',
  USER: 'user-svc',
  BILLING: 'billing-svc',
  NOTIFICATION: 'notification-svc',
} as const;

export type KafkaTopic = (typeof KAFKA_TOPICS)[keyof typeof KAFKA_TOPICS];
export type ServiceName = (typeof SERVICE_NAMES)[keyof typeof SERVICE_NAMES];

export interface EventEnvelope<TPayload> {
  id: string;
  type: KafkaTopic;
  version: 'v1';
  source: ServiceName;
  occurredAt: string;
  payload: TPayload;
}

export interface TenantCreatedPayload {
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  ownerEmail: string;
  ownerId: string;
  plan: string;
}

export interface UserInvitedPayload {
  tenantId: string;
  userId: string;
  email: string;
  role: string;
}

export function createEventEnvelope<TPayload>(
  type: KafkaTopic,
  source: ServiceName,
  payload: TPayload,
): EventEnvelope<TPayload> {
  return {
    id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    version: 'v1',
    source,
    occurredAt: new Date().toISOString(),
    payload,
  };
}

export * from '@saas/types';
