import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from './redis.service';

interface TenantRecord {
  id: string;
  slug: string;
  name: string;
  plan: string;
  status: string;
}

@Injectable()
export class TenantResolverService {
  constructor(
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
  ) {}

  async resolveBySlug(slug: string): Promise<TenantRecord> {
    const cacheKey = `tenant:${slug}`;
    const cached = await this.redisService.get(cacheKey);

    if (cached) {
      return JSON.parse(cached) as TenantRecord;
    }

    const tenantServiceUrl = this.configService.get<string>(
      'TENANT_SERVICE_URL',
      `http://localhost:${this.configService.get<string>('TENANT_SERVICE_PORT', '3002')}`,
    );
    const response = await fetch(`${tenantServiceUrl}/internal/tenants/${slug}`);

    if (!response.ok) {
      throw new NotFoundException(`Tenant "${slug}" not found`);
    }

    const tenant = (await response.json()) as TenantRecord;
    await this.redisService.set(cacheKey, JSON.stringify(tenant), 300);

    return tenant;
  }
}
