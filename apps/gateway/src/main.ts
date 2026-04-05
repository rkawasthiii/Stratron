import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AppModule } from './app.module';
import { RedisService } from './gateway/redis.service';
import { TenantResolverService } from './gateway/tenant-resolver.service';
import { createAuthMiddleware } from './gateway/auth.middleware';
import { createApiProxy } from './gateway/proxy.middleware';
import {
  createRequestContextMiddleware,
  createTenantMiddleware,
} from './gateway/tenant.middleware';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  const configService = app.get(ConfigService);
  const jwtService = app.get(JwtService);
  app.get(RedisService);
  const tenantResolverService = app.get(TenantResolverService);

  const appDomain = configService.get<string>('APP_DOMAIN', 'localhost');
  const serviceTargets = {
    auth: configService.get<string>(
      'AUTH_SERVICE_URL',
      `http://localhost:${configService.get<string>('AUTH_SERVICE_PORT', '3001')}`,
    ),
    tenants: configService.get<string>(
      'TENANT_SERVICE_URL',
      `http://localhost:${configService.get<string>('TENANT_SERVICE_PORT', '3002')}`,
    ),
    users: configService.get<string>(
      'USER_SERVICE_URL',
      `http://localhost:${configService.get<string>('USER_SERVICE_PORT', '3003')}`,
    ),
    billing: configService.get<string>(
      'BILLING_SERVICE_URL',
      `http://localhost:${configService.get<string>('BILLING_SERVICE_PORT', '3004')}`,
    ),
    notifications: configService.get<string>(
      'NOTIFICATION_SERVICE_URL',
      `http://localhost:${configService.get<string>('NOTIFICATION_SERVICE_PORT', '3005')}`,
    ),
    projects: configService.get<string>(
      'AUTH_SERVICE_URL',
      `http://localhost:${configService.get<string>('AUTH_SERVICE_PORT', '3001')}`,
    ),
  };

  app.enableCors({
    origin: true,
    credentials: true,
  });

  app.use(createRequestContextMiddleware(appDomain));
  app.use('/api', createTenantMiddleware(tenantResolverService, appDomain));
  app.use('/api', createAuthMiddleware(jwtService));
  app.use('/api', createApiProxy(serviceTargets));

  const port = configService.get<number>('API_GATEWAY_PORT', 3000);
  await app.listen(port);
}

bootstrap();
