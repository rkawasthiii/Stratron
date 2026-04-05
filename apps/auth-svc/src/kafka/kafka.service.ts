import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Kafka, Producer, CompressionTypes } from 'kafkajs';
import {
  createEventEnvelope,
  type EventEnvelope,
  type KafkaTopic,
  SERVICE_NAMES,
} from '@saas/shared';

@Injectable()
export class KafkaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaService.name);
  private kafka!: Kafka;
  private producer!: Producer;
  private isConnected = false;
  private connectPromise?: Promise<void>;

  async onModuleInit() {
    this.kafka = new Kafka({
      clientId: SERVICE_NAMES.AUTH,
      brokers: [process.env.KAFKA_BROKERS || 'localhost:9092'],
      retry: {
        initialRetryTime: 300,
        retries: 5,
      },
    });

    this.producer = this.kafka.producer({
      idempotent: true,
    });

    await this.ensureConnected();
  }

  async onModuleDestroy() {
    if (this.isConnected) {
      await this.producer.disconnect();
    }
  }

  private async ensureConnected(): Promise<void> {
    if (this.isConnected) {
      return;
    }

    if (!this.connectPromise) {
      this.connectPromise = this.producer
        .connect()
        .then(() => {
          this.isConnected = true;
          this.logger.log('Kafka producer connected');
        })
        .catch((error) => {
          this.isConnected = false;
          this.logger.warn(
            'Kafka producer connection failed; continuing without broker connectivity for now.',
          );
          this.logger.error(error);
        })
        .finally(() => {
          this.connectPromise = undefined;
        });
    }

    await this.connectPromise;
  }

  async publish<TPayload>(
    topic: KafkaTopic,
    key: string,
    payload: TPayload,
  ): Promise<EventEnvelope<TPayload> | undefined> {
    try {
      await this.ensureConnected();

      if (!this.isConnected) {
        this.logger.warn(
          `Skipping publish to ${topic} because the Kafka producer is not connected.`,
        );
        return undefined;
      }

      const envelope = createEventEnvelope(topic, SERVICE_NAMES.AUTH, payload);

      await this.producer.send({
        topic,
        compression: CompressionTypes.GZIP,
        messages: [
          {
            key,
            value: JSON.stringify(envelope),
          },
        ],
      });

      this.logger.log(`Published event to ${topic}`);

      return envelope;
    } catch (error) {
      this.logger.error(`Failed to publish to ${topic}`, error);
      return undefined;
    }
  }
}
