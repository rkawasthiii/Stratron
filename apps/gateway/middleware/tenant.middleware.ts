import {
  Injectable,
  NestMiddleware,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
// import { InjectDataSource } from '@nestjs/typeorm';
// import { DataSource } from 'typeorm';
import { RedisService } from '../redis/redis.service';

// Extend Express Request to carry tenant info
declare global {
  namespace Express {
    interface Request {
      tenantId?: string;
      tenantSlug?: string;
      tenantPlan?: string;
    }
  }
}

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(private readonly redis: RedisService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    const host = req.hostname; // e.g. "acme.localhost"

    // Extract slug from subdomain
    const parts = host.split('.');
    const slug = parts.length >= 2 ? parts[0] : null;

    // Skip tenant resolution for health checks
    if (req.path === '/health') return next();

    if (!slug || slug === 'localhost' || slug === 'www') {
      throw new BadRequestException(
        'Missing tenant. Use format: tenant-slug.localhost:3000',
      );
    }

    // Step 1: Check Redis cache first
    const cacheKey = `tenant:${slug}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      // Cache HIT — parse and attach to request, never touch Postgres
      const tenant = JSON.parse(cached);
      req.tenantId = tenant.id;
      req.tenantSlug = tenant.slug;
      req.tenantPlan = tenant.plan;
      return next();
    }

    // Step 2: Cache MISS — go to Postgres
    // We use a raw query here because gateway doesn't have full Prisma setup
    // Each service has its own Prisma client
    const result = await fetch(
      `http://localhost:${process.env.TENANT_SERVICE_PORT}/internal/tenants/${slug}`,
    ).then((r) => r.json()).catch(() => null);

    if (!result || result.error) {
      throw new NotFoundException(`Tenant "${slug}" not found`);
    }

    // Step 3: Store in Redis for 5 minutes
    await this.redis.set(cacheKey, JSON.stringify(result), 300);

    // Step 4: Stamp request with tenant context
    req.tenantId = result.id;
    req.tenantSlug = result.slug;
    req.tenantPlan = result.plan;

    // Forward tenant context to downstream services via headers
    res.setHeader('x-tenant-id', result.id);
    res.setHeader('x-tenant-slug', result.slug);

    next();
  }
}