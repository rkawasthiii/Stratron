import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { AsyncLocalStorage } from 'async_hooks';

export const tenantStorage = new AsyncLocalStorage<{ tenantId: string }>();

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private prismaClient !: PrismaClient;

  async onModuleInit() {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL,
    });
    this.prismaClient = new PrismaClient({ adapter });
    await this.prismaClient.$connect();
    console.log('Database connected');
  }

  async onModuleDestroy() {
    await this.prismaClient.$disconnect();
  }

  // Raw client — used by auth (no tenant scoping)
  get client(): PrismaClient {
    return this.prismaClient;
  }

  // Get current tenantId from request context
  get currentTenantId(): string | undefined {
    return tenantStorage.getStore()?.tenantId;
  }

  // Tenant-scoped project queries
 get project() {
  const tenantId = this.currentTenantId;
  const prisma = this.prismaClient;

  return {
    findMany: (args: any = {}) =>
      // @ts-ignore
      prisma.project.findMany({
        ...args,
        where: { ...args.where, ...(tenantId && { tenantId }) },
      }),

    findFirst: (args: any = {}) =>
      // @ts-ignore
      prisma.project.findFirst({
        ...args,
        where: { ...args.where, ...(tenantId && { tenantId }) },
      }),

    create: (args: any) =>
      // @ts-ignore
      prisma.project.create({
        ...args,
        data: { ...args.data, ...(tenantId && { tenantId }) },
      }),

    update: (args: any) =>
      // @ts-ignore
      prisma.project.update({
        ...args,
        where: { ...args.where, ...(tenantId && { tenantId }) },
      }),

    delete: (args: any) =>
      // @ts-ignore
      prisma.project.delete({
        ...args,
        where: { ...args.where, ...(tenantId && { tenantId }) },
      }),
  };
}
  async withTenant<T>(tenantId: string, fn: () => Promise<T>): Promise<T> {
    return tenantStorage.run({ tenantId }, fn);
  }
}