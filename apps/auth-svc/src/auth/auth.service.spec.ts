import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { KafkaService } from '../kafka/kafka.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;
  let prismaService: {
    client: {
      user: { findUnique: jest.Mock };
      tenant: { findUnique: jest.Mock };
      $transaction: jest.Mock;
    };
  };
  let jwtService: jest.Mocked<JwtService>;
  let configService: jest.Mocked<ConfigService>;
  let kafkaService: jest.Mocked<KafkaService>;
  const bcryptHash = bcrypt.hash as jest.Mock;
  const bcryptCompare = bcrypt.compare as jest.Mock;

  beforeEach(() => {
    prismaService = {
      client: {
        user: { findUnique: jest.fn() },
        tenant: { findUnique: jest.fn() },
        $transaction: jest.fn(),
      },
    };

    jwtService = {
      signAsync: jest.fn(),
    } as unknown as jest.Mocked<JwtService>;

    configService = {
      get: jest.fn((key: string, defaultValue?: string) => {
        const values: Record<string, string> = {
          JWT_SECRET: 'secret',
          JWT_REFRESH_SECRET: 'refresh-secret',
          JWT_EXPIRY: '15m',
          JWT_REFRESH_EXPIRY: '7d',
        };

        return values[key] ?? defaultValue;
      }),
    } as unknown as jest.Mocked<ConfigService>;

    kafkaService = {
      publish: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<KafkaService>;

    bcryptHash.mockReset();
    bcryptCompare.mockReset();

    service = new AuthService(
      prismaService as unknown as PrismaService,
      jwtService,
      configService,
      kafkaService,
    );
  });

  it('rejects login when tenant context is missing', async () => {
    await expect(
      service.login(
        { email: 'owner@acme.com', password: 'Password123!' },
        undefined,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects registration when the email already exists', async () => {
    prismaService.client.user.findUnique.mockResolvedValue({ id: 'user-1' });
    prismaService.client.tenant.findUnique.mockResolvedValue(null);

    await expect(
      service.register({
        email: 'owner@acme.com',
        password: 'Password123!',
        organisationName: 'Acme Corp',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('registers a tenant, publishes an event, and returns tokens', async () => {
    prismaService.client.user.findUnique.mockResolvedValue(null);
    prismaService.client.tenant.findUnique.mockResolvedValue(null);
    bcryptHash.mockResolvedValue('hashed-password');
    jwtService.signAsync
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');

    prismaService.client.$transaction.mockImplementation(async (callback) =>
      callback({
        tenant: {
          create: jest.fn().mockResolvedValue({
            id: 'tenant-1',
            slug: 'acme-corp',
            name: 'Acme Corp',
            plan: 'free',
            status: 'active',
          }),
        },
        user: {
          create: jest.fn().mockResolvedValue({
            id: 'user-1',
            email: 'owner@acme.com',
          }),
        },
        membership: {
          create: jest.fn().mockResolvedValue({ role: 'owner' }),
        },
      }),
    );

    const result = await service.register({
      email: 'owner@acme.com',
      password: 'Password123!',
      organisationName: 'Acme Corp',
    });

    expect(kafkaService.publish).toHaveBeenCalledWith('tenant.created', 'tenant-1', {
      tenantId: 'tenant-1',
      tenantSlug: 'acme-corp',
      tenantName: 'Acme Corp',
      ownerEmail: 'owner@acme.com',
      ownerId: 'user-1',
      plan: 'free',
    });
    expect(result).toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user: {
        id: 'user-1',
        email: 'owner@acme.com',
        role: 'owner',
        tenantId: 'tenant-1',
        tenantSlug: 'acme-corp',
      },
    });
  });

  it('rejects login with an invalid password', async () => {
    prismaService.client.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'owner@acme.com',
      passwordHash: 'stored-hash',
      memberships: [
        {
          role: 'owner',
          tenant: { id: 'tenant-1', slug: 'acme-corp' },
        },
      ],
    });
    bcryptCompare.mockResolvedValue(false);

    await expect(
      service.login(
        { email: 'owner@acme.com', password: 'wrong-password' },
        'tenant-1',
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
