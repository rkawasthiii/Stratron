import type { Request, Response, NextFunction } from 'express';
import { JwtService } from '@nestjs/jwt';

const PUBLIC_PATHS = new Set(['/auth/register', '/auth/login']);

export function createAuthMiddleware(jwtService: JwtService) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (PUBLIC_PATHS.has(req.path) || req.method === 'OPTIONS') {
      return next();
    }

    const authorization = req.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Missing Bearer token',
        requestId: req.requestId,
      });
    }

    const token = authorization.slice('Bearer '.length);

    try {
      const payload = await jwtService.verifyAsync<Express.Request['user']>(token);

      if (!payload || !req.tenant || payload.tenantId !== req.tenant.id) {
        return res.status(401).json({
          message: 'Token tenant does not match the request tenant',
          requestId: req.requestId,
        });
      }

      req.user = payload;
      req.headers['x-user-id'] = payload.sub;
      req.headers['x-user-role'] = payload.role || '';
      req.headers['x-user-email'] = payload.email || '';
      next();
    } catch {
      return res.status(401).json({
        message: 'Invalid or expired token',
        requestId: req.requestId,
      });
    }
  };
}
