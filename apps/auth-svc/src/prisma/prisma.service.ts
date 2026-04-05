import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  BadRequestException,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { AsyncLocalStorage } from 'async_hooks';

interface ProjectRecord {
  id: string;
  name: string;
  description?: string | null;
  tenantId: string;
  createdAt: Date;
  updatedAt: Date;
}

type ProjectQueryArgs = {
  where?: Record<string, unknown>;
  data?: Record<string, unknown>;
  orderBy?: Record<string, unknown>;
};

export const tenantStorage = new AsyncLocalStorage<{ tenantId: string }>();

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private prismaClient!: PrismaClient;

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

  get client(): PrismaClient {
    return this.prismaClient;
  }

  get currentTenantId(): string | undefined {
    return tenantStorage.getStore()?.tenantId;
  }

  getRequiredTenantId(): string {
    const tenantId = this.currentTenantId;

    if (!tenantId) {
      throw new BadRequestException('Tenant context is required for this operation');
    }

    return tenantId;
  }

  private withTenantWhere(where?: Record<string, unknown>) {
    return {
      ...where,
      tenantId: this.getRequiredTenantId(),
    };
  }

  private withTenantData(data?: Record<string, unknown>) {
    return {
      ...data,
      tenantId: this.getRequiredTenantId(),
    };
  }

  get project() {
    const prisma = this.prismaClient as PrismaClient & {
      project: {
        findMany(args?: ProjectQueryArgs): Promise<ProjectRecord[]>;
        findFirst(args?: ProjectQueryArgs): Promise<ProjectRecord | null>;
        create(args: ProjectQueryArgs): Promise<ProjectRecord>;
        update(args: ProjectQueryArgs): Promise<ProjectRecord>;
        delete(args: ProjectQueryArgs): Promise<ProjectRecord>;
      };
    };

    return {
      findMany: (args: ProjectQueryArgs = {}) =>
        prisma.project.findMany({
          ...args,
          where: this.withTenantWhere(args.where),
        }),

      findFirst: (args: ProjectQueryArgs = {}) =>
        prisma.project.findFirst({
          ...args,
          where: this.withTenantWhere(args.where),
        }),

      create: (args: ProjectQueryArgs) =>
        prisma.project.create({
          ...args,
          data: this.withTenantData(args.data),
        }),

      update: (args: ProjectQueryArgs) =>
        prisma.project.update({
          ...args,
          where: this.withTenantWhere(args.where),
        }),

      delete: (args: ProjectQueryArgs) =>
        prisma.project.delete({
          ...args,
          where: this.withTenantWhere(args.where),
        }),
    };
  }

  async withTenant<T>(tenantId: string, fn: () => Promise<T>): Promise<T> {
    return tenantStorage.run({ tenantId }, fn);
  }
}
