import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { KafkaConsumer } from '../kafka/kafka.consumer';

@Module({
  providers: [NotificationsService, KafkaConsumer],
})
export class NotificationsModule {}
