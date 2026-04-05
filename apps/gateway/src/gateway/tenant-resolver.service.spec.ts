import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TenantResolverService } from './tenant-resolver.service';
import { RedisService } from './redis.service';

describe('TenantResolverService', () => {
  const tenant = {
    id: 'tenant-1',
    slug: 'acme',
    name: 'Acme',
    plan: 'free',
    status: 'active',
  };

  let configService: jest.Mocked<ConfigService>;
  let redisService: jest.Mocked<RedisService>;
  let service: TenantResolverService;

  beforeEach(() => {
    configService = {
      get: jest.fn().mockReturnValue('3002'),
    } as unknown as jest.Mocked<ConfigService>;

    redisService = {
      get: jest.fn(),
      set: jest.fn(),
    } as unknown as jest.Mocked<RedisService>;

    service = new TenantResolverService(configService, redisService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns cached tenant data when present', async () => {
    redisService.get.mockResolvedValue(JSON.stringify(tenant));
    const fetchSpy = jest.spyOn(global, 'fetch');

    await expect(service.resolveBySlug('acme')).resolves.toEqual(tenant);
    expect(redisService.get).toHaveBeenCalledWith('tenant:acme');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('fetches and caches tenant data on cache miss', async () => {
    redisService.get.mockResolvedValue(null);
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => tenant,
    } as Response);

    await expect(service.resolveBySlug('acme')).resolves.toEqual(tenant);
    expect(redisService.set).toHaveBeenCalledWith(
      'tenant:acme',
      JSON.stringify(tenant),
      300,
    );
  });

  it('throws when tenant service does not find the tenant', async () => {
    redisService.get.mockResolvedValue(null);
    jest.spyOn(global, 'fetch').mockResolvedValue({ ok: false } as Response);

    await expect(service.resolveBySlug('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
