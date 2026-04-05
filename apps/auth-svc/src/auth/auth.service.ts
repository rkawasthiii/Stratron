import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { KAFKA_TOPICS, type TenantCreatedPayload } from '@saas/shared';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { KafkaService } from '../kafka/kafka.service';

export interface JwtPayload {
  sub: string;
  email: string;
  tenantId: string;
  tenantSlug: string;
  role: string;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
    private kafka: KafkaService,
  ) {}

  private async signTokens(payload: JwtPayload) {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret: this.config.get('JWT_SECRET'),
        expiresIn: this.config.get('JWT_EXPIRY', '15m'),
      }),
      this.jwt.signAsync(
        { sub: payload.sub, tenantId: payload.tenantId },
        {
          secret: this.config.get('JWT_REFRESH_SECRET'),
          expiresIn: this.config.get('JWT_REFRESH_EXPIRY', '7d'),
        },
      ),
    ]);

    return {
      accessToken,
      refreshToken,
      user: {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
        tenantId: payload.tenantId,
        tenantSlug: payload.tenantSlug,
      },
    };
  }

  async register(dto: RegisterDto) {
    const slug = dto.organisationName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    const [existingUser, existingTenant] = await Promise.all([
      this.prisma.client.user.findUnique({
        where: { email: dto.email },
        select: { id: true },
      }),
      this.prisma.client.tenant.findUnique({
        where: { slug },
        select: { id: true },
      }),
    ]);

    if (existingUser) {
      throw new ConflictException('An account with this email already exists');
    }

    if (existingTenant) {
      throw new ConflictException(`Organisation slug "${slug}" is already taken`);
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const result = await this.prisma.client.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          slug,
          name: dto.organisationName,
          plan: 'free',
          status: 'active',
        },
        select: {
          id: true,
          slug: true,
          name: true,
          plan: true,
          status: true,
        },
      });

      const user = await tx.user.create({
        data: { email: dto.email, passwordHash },
        select: { id: true, email: true },
      });

      const membership = await tx.membership.create({
        data: { userId: user.id, tenantId: tenant.id, role: 'owner' },
        select: { role: true },
      });

      return { tenant, user, membership };
    });

    const eventPayload: TenantCreatedPayload = {
      tenantId: result.tenant.id,
      tenantSlug: result.tenant.slug,
      tenantName: result.tenant.name,
      ownerEmail: result.user.email,
      ownerId: result.user.id,
      plan: result.tenant.plan,
    };

    await this.kafka.publish(KAFKA_TOPICS.TENANT_CREATED, result.tenant.id, eventPayload);

    return this.signTokens({
      sub: result.user.id,
      email: result.user.email,
      tenantId: result.tenant.id,
      tenantSlug: result.tenant.slug,
      role: result.membership.role,
    });
  }

  async login(dto: LoginDto, tenantId?: string) {
    if (!tenantId) {
      throw new BadRequestException('Tenant context is required for login');
    }

    const user = await this.prisma.client.user.findUnique({
      where: { email: dto.email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        memberships: {
          where: { tenantId },
          select: {
            role: true,
            tenant: {
              select: { id: true, slug: true },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const membership = user.memberships[0];
    if (!membership?.tenant) {
      throw new UnauthorizedException('You are not a member of this organisation');
    }

    return this.signTokens({
      sub: user.id,
      email: user.email,
      tenantId: membership.tenant.id,
      tenantSlug: membership.tenant.slug,
      role: membership.role,
    });
  }
}
