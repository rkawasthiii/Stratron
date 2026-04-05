import { randomUUID } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { TenantResolverService } from './tenant-resolver.service';

const TENANT_OPTIONAL_PATHS = new Set(['/auth/register']);

function extractTenantSlug(hostname: string, appDomain: string): string | null {
  const normalizedHost = hostname.toLowerCase();
  const normalizedDomain = appDomain.toLowerCase();

  if (normalizedHost === normalizedDomain || normalizedHost === 'localhost') {
    return null;
  }

  if (normalizedDomain === 'localhost' && normalizedHost.endsWith('.localhost')) {
    return normalizedHost.replace(/\.localhost$/, '');
  }

  if (normalizedHost.endsWith(`.${normalizedDomain}`)) {
    return normalizedHost.slice(0, -(normalizedDomain.length + 1));
  }

  return null;
}

export function createRequestContextMiddleware(appDomain: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const requestId = req.headers['x-request-id']?.toString() || randomUUID();
    req.requestId = requestId;
    req.headers['x-request-id'] = requestId;
    res.setHeader('x-request-id', requestId);
    res.setHeader('x-app-domain', appDomain);
    next();
  };
}

export function createTenantMiddleware(
  tenantResolverService: TenantResolverService,
  appDomain: string,
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (TENANT_OPTIONAL_PATHS.has(req.path) || req.method === 'OPTIONS') {
      return next();
    }

    const slug = extractTenantSlug(req.hostname, appDomain);

    if (!slug) {
      return res.status(400).json({
        message: 'Tenant subdomain is required',
        requestId: req.requestId,
      });
    }

    try {
      const tenant = await tenantResolverService.resolveBySlug(slug);
      req.tenant = tenant;
      req.headers['x-tenant-id'] = tenant.id;
      req.headers['x-tenant-slug'] = tenant.slug;
      req.headers['x-tenant-plan'] = tenant.plan;
      req.headers['x-tenant-name'] = tenant.name;
      next();
    } catch (error) {
      return res.status(404).json({
        message: error instanceof Error ? error.message : 'Tenant not found',
        requestId: req.requestId,
      });
    }
  };
}
