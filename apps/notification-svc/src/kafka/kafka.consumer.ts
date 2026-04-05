import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { Kafka, Consumer, EachMessagePayload } from 'kafkajs';
import {
  KAFKA_TOPICS,
  SERVICE_NAMES,
  type EventEnvelope,
  type KafkaTopic,
} from '@saas/shared';

type MessageHandler<TPayload = unknown> = (
  event: EventEnvelope<TPayload>,
  key: string,
) => Promise<void>;

@Injectable()
export class KafkaConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaConsumer.name);
  private kafka!: Kafka;
  private consumer!: Consumer;
  private handlers = new Map<KafkaTopic, MessageHandler>();
  private isConnected = false;
  private reconnectTimer?: NodeJS.Timeout;

  async onModuleInit() {
    this.kafka = new Kafka({
      clientId: SERVICE_NAMES.NOTIFICATION,
      brokers: [process.env.KAFKA_BROKERS || 'localhost:9092'],
      retry: { initialRetryTime: 300, retries: 5 },
    });

    this.consumer = this.kafka.consumer({
      groupId: 'notification-svc-group',
    });

    this.consumer.on(this.consumer.events.CRASH, async () => {
      this.isConnected = false;
      this.logger.warn('Kafka consumer crashed; scheduling reconnect.');
      this.scheduleReconnect();
    });

    this.consumer.on(this.consumer.events.DISCONNECT, async () => {
      this.isConnected = false;
      this.logger.warn('Kafka consumer disconnected; scheduling reconnect.');
      this.scheduleReconnect();
    });

    await this.connectConsumer();
  }

  async onModuleDestroy() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = undefined;
    }

    if (this.isConnected) {
      await this.consumer.disconnect();
    }
  }

  registerHandler(topic: KafkaTopic, handler: MessageHandler) {
    this.handlers.set(topic, handler);
  }

  private async connectConsumer(): Promise<void> {
    try {
      await this.consumer.connect();
      await this.consumer.subscribe({
        topics: [KAFKA_TOPICS.TENANT_CREATED, KAFKA_TOPICS.USER_INVITED],
        fromBeginning: false,
      });

      await this.consumer.run({
        eachMessage: async (payload: EachMessagePayload) => {
          await this.handleMessage(payload);
        },
      });

      this.isConnected = true;
      this.logger.log('Kafka consumer connected and listening');
    } catch (error) {
      this.isConnected = false;
      this.logger.warn(
        'Kafka consumer connection failed; retrying in 5 seconds.',
      );
      this.logger.error(error);
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) {
      return;
    }

    this.reconnectTimer = setTimeout(async () => {
      this.reconnectTimer = undefined;
      await this.connectConsumer();
    }, 5000);
  }

  private async handleMessage({ topic, message }: EachMessagePayload) {
    try {
      const event = JSON.parse(message.value?.toString() || '{}') as EventEnvelope<unknown>;
      const key = message.key?.toString() || '';

      this.logger.log(`Received message on topic: ${topic}`);

      const handler = this.handlers.get(topic as KafkaTopic);
      if (handler) {
        await handler(event, key);
      } else {
        this.logger.warn(`No handler registered for topic: ${topic}`);
      }
    } catch (error) {
      this.logger.error(`Error processing message from ${topic}`, error);
    }
  }
}
