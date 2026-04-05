import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Headers,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { InviteUserDto } from './dto/invite-user.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get()
  findAll(@Headers('x-tenant-id') tenantId: string) {
    return this.usersService.findAll(tenantId);
  }

  @Post('invite')
  invite(
    @Headers('x-tenant-id') tenantId: string,
    @Body() dto: InviteUserDto,
  ) {
    return this.usersService.invite(tenantId, dto);
  }

  @Patch(':id/role')
  updateRole(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') userId: string,
    @Body() dto: UpdateRoleDto,
  ) {
    return this.usersService.updateRole(tenantId, userId, dto);
  }

  @Delete(':id')
  remove(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') userId: string,
    @Headers('x-user-id') requesterId: string,
  ) {
    return this.usersService.remove(tenantId, userId, requesterId);
  }
}
