import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateProjectDto,
  ProjectResponseDto,
} from './dto/create-project.dto';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(): Promise<ProjectResponseDto[]> {
    return this.prisma.project.findMany({
      orderBy: { createdAt: 'desc' },
    }) as Promise<ProjectResponseDto[]>;
  }

  create(dto: CreateProjectDto): Promise<ProjectResponseDto> {
    return this.prisma.project.create({
      data: {
        name: dto.name,
        description: dto.description,
      },
    }) as Promise<ProjectResponseDto>;
  }
}
