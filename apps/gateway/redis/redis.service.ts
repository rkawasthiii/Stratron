import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client: Redis;

  constructor(private config: ConfigService) {}

  // Called automatically when the NestJS module starts
  onModuleInit() {
    this.client = new Redis({
      host: this.config.get('REDIS_HOST', 'localhost'),
      port: this.config.get<number>('REDIS_PORT', 6379),
      password: this.config.get('REDIS_PASSWORD', 'redis_password'),
    });

    this.client.on('connect', () => console.log('Redis connected'));
    this.client.on('error', (err) => console.error('Redis error:', err));
  }

  // Called automatically when NestJS shuts down — clean disconnect
  onModuleDestroy() {
    this.client.disconnect();
  }

  // Store a value with optional TTL (seconds)
  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, 'EX', ttlSeconds);
    } else {
      await this.client.set(key, value);
    }
  }

  // Get a value — returns null if key doesn't exist or expired
  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  // Delete a key (used for cache invalidation)
  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  // Increment a counter — used for rate limiting
  // Returns the new value after increment
  async incr(key: string, ttlSeconds: number): Promise<number> {
    const count = await this.client.incr(key);
    // Only set TTL on first increment — don't reset the window
    if (count === 1) {
      await this.client.expire(key, ttlSeconds);
    }
    return count;
  }
}