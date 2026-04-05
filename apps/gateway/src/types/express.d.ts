import type { JwtPayload } from '@nestjs/jwt';

declare global {
  namespace Express {
    interface Request {
      tenant?: {
        id: string;
        slug: string;
        name?: string;
        plan?: string;
        status?: string;
      };
      user?: JwtPayload & {
        sub: string;
        email?: string;
        tenantId: string;
        tenantSlug?: string;
        role?: string;
      };
      requestId?: string;
    }
  }
}

export {};
