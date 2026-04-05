import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Headers,
} from '@nestjs/common';
import { TenantsService } from './tenants.service';
import { UpdateTenantDto } from './dto/update-tenant.dto';

@Controller()
export class TenantsController {
  constructor(private tenantsService: TenantsService) {}

  // Internal endpoint — called by API Gateway to resolve subdomain
  // NOT exposed publicly — only gateway can call this
  @Get('internal/tenants/:slug')
  findBySlug(@Param('slug') slug: string) {
    return this.tenantsService.findBySlug(slug);
  }

  // Public endpoint — get current tenant's info
  @Get('tenants/me')
  findMe(@Headers('x-tenant-id') tenantId: string) {
    return this.tenantsService.findById(tenantId);
  }

  // Get tenant by ID
  @Get('tenants/:id')
  findById(@Param('id') id: string) {
    return this.tenantsService.findById(id);
  }

  // Update tenant — only owner can do this (enforced by gateway RBAC)
  @Patch('tenants/:id')
  update(@Param('id') id: string, @Body() dto: UpdateTenantDto) {
    return this.tenantsService.update(id, dto);
  }

  // Get member count for a tenant
  @Get('tenants/:id/members/count')
  getMemberCount(@Param('id') id: string) {
    return this.tenantsService.getMemberCount(id);
  }
}