import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateTenantDto } from './dto/update-tenant.dto';

@Injectable()
export class TenantsService {
  constructor(private prisma: PrismaService) {}

  // Used by API Gateway to resolve subdomain → tenantId
  // This is the most called endpoint in the entire system
  async findBySlug(slug: string) {
    const tenant = await this.prisma.client.tenant.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        name: true,
        plan: true,
        status: true,
      },
    });

    if (!tenant) {
      throw new NotFoundException(`Tenant "${slug}" not found`);
    }

    // Reject suspended tenants — no requests pass through
    if (tenant.status === 'suspended') {
      throw new NotFoundException(`Tenant "${slug}" is suspended`);
    }

    return tenant;
  }

  async findById(id: string) {
    const tenant = await this.prisma.client.tenant.findUnique({
      where: { id },
      select: {
        id: true,
        slug: true,
        name: true,
        plan: true,
        status: true,
        createdAt: true,
        memberships: {
          select: {
            userId: true,
            role: true,
          },
        },
      },
    });

    if (!tenant) {
      throw new NotFoundException(`Tenant not found`);
    }

    return tenant;
  }

  async update(id: string, dto: UpdateTenantDto) {
    return this.prisma.client.tenant.update({
      where: { id },
      data: dto,
    });
  }

  async getMemberCount(tenantId: string): Promise<number> {
    return this.prisma.client.membership.count({
      where: { tenantId },
    });
  }
}