import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { tenantStorage } from './prisma.service';

@Injectable()
export class TenantContextMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // tenantId was stamped by the API Gateway into x-tenant-id header
    const tenantId = req.headers['x-tenant-id'] as string;

    if (tenantId) {
      // Run the rest of this request inside a tenant-scoped storage context
      // Every Prisma query made during this request automatically gets
      // the tenantId injected — no need to pass it manually
      tenantStorage.run({ tenantId }, () => next());
    } else {
      next();
    }
  }
}