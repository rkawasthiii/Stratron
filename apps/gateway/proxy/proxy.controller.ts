import { All, Controller, Param, Req, Res } from '@nestjs/common';
import { createProxyMiddleware } from 'http-proxy-middleware';
import type { Request, Response } from 'express';

interface TenantRequest extends Request {
  tenantId:   string;
  tenantSlug: string;
  tenantPlan: string;
}

const SERVICE_MAP: Record<string, string> = {
  auth:          process.env.AUTH_SERVICE_PORT          || '3001',
  tenants:       process.env.TENANT_SERVICE_PORT        || '3002',
  users:         process.env.USER_SERVICE_PORT          || '3003',
  billing:       process.env.BILLING_SERVICE_PORT       || '3004',
  notifications: process.env.NOTIFICATION_SERVICE_PORT || '3005',
};

@Controller('api')
export class ProxyController {

  @All(':service/(.*)')
  proxy(
    @Param('service') service: string,
    @Req() req: TenantRequest,
    @Res() res: Response,
  ) {
    const port = SERVICE_MAP[service];

    // ✅ Must use res.json() manually — @Res() disables NestJS exceptions
    if (!port) {
      res.status(404).json({ error: `Service "${service}" not found` });
      return;
    }

    // ✅ Attach tenant headers before proxying
    req.headers['x-tenant-id']   = req.tenantId;
    req.headers['x-tenant-slug'] = req.tenantSlug;
    req.headers['x-tenant-plan'] = req.tenantPlan;

    // ✅ Create and immediately invoke proxy
    createProxyMiddleware({
      target:       `http://localhost:${port}`,
      changeOrigin: true,
      on: {
        error: (_err, _req, res: any) => {
          res.status(502).json({ error: 'Bad Gateway — service unavailable' });
        },
      },
    })(req, res, (err?: any) => {
      if (err) {
        res.status(500).json({ error: 'Proxy error' });
      }
    });
  }
}