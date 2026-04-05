import type { Request, Response, NextFunction } from 'express';
import { createProxyMiddleware, type Options } from 'http-proxy-middleware';

const SERVICE_TARGET_MAP: Record<string, string> = {
  auth: 'http://localhost:3001',
  tenants: 'http://localhost:3002',
  users: 'http://localhost:3003',
  billing: 'http://localhost:3004',
  notifications: 'http://localhost:3005',
  projects: 'http://localhost:3001',
};

function normalizeTarget(target: string | undefined): string | undefined {
  if (!target) {
    return undefined;
  }

  if (target.startsWith('http://') || target.startsWith('https://')) {
    return target;
  }

  return `http://localhost:${target}`;
}

export function createApiProxy(serviceTargets: Partial<Record<string, string>>) {
  const proxy = createProxyMiddleware<Request, Response>({
    changeOrigin: true,
    selfHandleResponse: false,
    router: (req) => {
      const serviceName = req.path.split('/').filter(Boolean)[0];
      const target = normalizeTarget(serviceTargets[serviceName]) ?? SERVICE_TARGET_MAP[serviceName];
      return target;
    },
    on: {
      proxyReq: (proxyReq, req) => {
        if (req.requestId) {
          proxyReq.setHeader('x-request-id', req.requestId);
        }
      },
    },
  } as Options<Request, Response>);

  return (req: Request, res: Response, next: NextFunction) => {
    const serviceName = req.path.split('/').filter(Boolean)[0];
    const target = normalizeTarget(serviceTargets[serviceName]) ?? SERVICE_TARGET_MAP[serviceName];

    if (!target) {
      return res.status(404).json({
        message: `Unknown service route: ${serviceName}`,
        requestId: req.requestId,
      });
    }

    return proxy(req, res, next);
  };
}
