import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import {
  KAFKA_TOPICS,
  type EventEnvelope,
  type TenantCreatedPayload,
  type UserInvitedPayload,
} from '@saas/shared';
import { KafkaConsumer } from '../kafka/kafka.consumer';

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private kafkaConsumer: KafkaConsumer) {}

  onModuleInit() {
    this.kafkaConsumer.registerHandler(
      KAFKA_TOPICS.TENANT_CREATED,
      this.handleTenantCreated.bind(this),
    );

    this.kafkaConsumer.registerHandler(
      KAFKA_TOPICS.USER_INVITED,
      this.handleUserInvited.bind(this),
    );
  }

  private async handleTenantCreated(event: EventEnvelope<TenantCreatedPayload>) {
    this.logger.log(`New tenant registered: ${event.payload.tenantSlug}`);
    this.logger.log(
      [
        '--------------------------------',
        `Event: ${event.type}`,
        `EventId: ${event.id}`,
        `WELCOME EMAIL -> ${event.payload.ownerEmail}`,
        `Organisation: ${event.payload.tenantName}`,
        `Plan: ${event.payload.plan}`,
        '--------------------------------',
      ].join('\n'),
    );
  }

  private async handleUserInvited(event: EventEnvelope<UserInvitedPayload>) {
    this.logger.log(
      `User invited: ${event.payload.email} to tenant ${event.payload.tenantId}`,
    );
    this.logger.log(
      [
        '--------------------------------',
        `Event: ${event.type}`,
        `EventId: ${event.id}`,
        `INVITE EMAIL -> ${event.payload.email}`,
        `Role: ${event.payload.role}`,
        `TenantId: ${event.payload.tenantId}`,
        '--------------------------------',
      ].join('\n'),
    );
  }
}
