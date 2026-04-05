import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private prismaClient!: PrismaClient;

  async onModuleInit() {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL,
    });
    this.prismaClient = new PrismaClient({ adapter });
    await this.prismaClient.$connect();
    console.log('Tenant DB connected');
  }

  async onModuleDestroy() {
    await this.prismaClient.$disconnect();
  }

  get client(): PrismaClient {
    return this.prismaClient;
  }
}
