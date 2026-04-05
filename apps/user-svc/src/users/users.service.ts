import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { KAFKA_TOPICS, type UserInvitedPayload } from '@saas/shared';
import { PrismaService } from '../prisma/prisma.service';
import { InviteUserDto } from './dto/invite-user.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { KafkaService } from '../kafka/kafka.service';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private kafka: KafkaService,
  ) {}

  async findAll(tenantId: string) {
    const memberships = await this.prisma.client.membership.findMany({
      where: { tenantId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return memberships.map((membership) => ({
      id: membership.user.id,
      email: membership.user.email,
      role: membership.role,
      joinedAt: membership.createdAt,
    }));
  }

  async invite(tenantId: string, dto: InviteUserDto) {
    let user = await this.prisma.client.user.findUnique({
      where: { email: dto.email },
    });

    if (user) {
      const existingMembership = await this.prisma.client.membership.findUnique({
        where: {
          userId_tenantId: {
            userId: user.id,
            tenantId,
          },
        },
      });

      if (existingMembership) {
        throw new ConflictException('User is already a member of this organisation');
      }
    }

    if (!user) {
      user = await this.prisma.client.user.create({
        data: {
          email: dto.email,
          passwordHash: 'INVITE_PENDING',
        },
      });
    }

    const membership = await this.prisma.client.membership.create({
      data: {
        userId: user.id,
        tenantId,
        role: dto.role || 'member',
      },
    });

    const eventPayload: UserInvitedPayload = {
      tenantId,
      userId: user.id,
      email: dto.email,
      role: dto.role || 'member',
    };

    await this.kafka.publish(KAFKA_TOPICS.USER_INVITED, tenantId, eventPayload);

    return {
      userId: user.id,
      email: user.email,
      role: membership.role,
      message: 'Invitation sent',
    };
  }

  async updateRole(tenantId: string, userId: string, dto: UpdateRoleDto) {
    const membership = await this.prisma.client.membership.findUnique({
      where: {
        userId_tenantId: { userId, tenantId },
      },
    });

    if (!membership) {
      throw new NotFoundException('User is not a member of this organisation');
    }

    if (membership.role === 'owner') {
      throw new ForbiddenException('Cannot change the role of an organisation owner');
    }

    return this.prisma.client.membership.update({
      where: {
        userId_tenantId: { userId, tenantId },
      },
      data: { role: dto.role },
    });
  }

  async remove(tenantId: string, userId: string, requesterId: string) {
    const membership = await this.prisma.client.membership.findUnique({
      where: {
        userId_tenantId: { userId, tenantId },
      },
    });

    if (!membership) {
      throw new NotFoundException('User is not a member of this organisation');
    }

    if (membership.role === 'owner') {
      throw new ForbiddenException('Cannot remove the organisation owner');
    }

    if (userId === requesterId) {
      throw new ForbiddenException('Cannot remove yourself from the organisation');
    }

    await this.prisma.client.membership.delete({
      where: {
        userId_tenantId: { userId, tenantId },
      },
    });

    return { message: 'Member removed successfully' };
  }
}
