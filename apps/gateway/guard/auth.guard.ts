import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

interface TenantRequest extends Request {
  tenantId:   string;
  tenantSlug: string;
  tenantPlan: string;
  user?:      any;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private jwt:    JwtService,
    private config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<TenantRequest>();

    // ✅ Public paths — no decorator needed
    const publicPaths = ['/health', '/api/auth/login', '/api/auth/register'];
    if (publicPaths.includes(req.path)) return true;

    const authHeader = req.headers['authorization'];
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing authorization token');
    }

    const token = authHeader.split(' ')[1];

    let payload: any;

    // ✅ Only JWT errors caught here
    try {
      payload = await this.jwt.verifyAsync(token, {
        secret: this.config.get<string>('JWT_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    // ✅ Tenant check outside try/catch — won't be swallowed
    if (payload.tenantId !== req.tenantId) {
      throw new UnauthorizedException('Token tenant does not match request tenant');
    }

    req.user = payload;
    return true;
  }
}