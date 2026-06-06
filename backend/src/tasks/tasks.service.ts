import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateTaskDto } from './dto/create-task.dto';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  listTasks() {
    return this.prisma.task.findMany({
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async getTask(id: string) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) {
      throw new NotFoundException(`Task ${id} not found`);
    }
    return task;
  }

  async createTask(dto: CreateTaskDto) {
    // Build a short single-line preview that the task board renders in the list.
    const preview = dto.description
      ? dto.description.trim().replace(/\s+/g, ' ').slice(0, 140)
      : null;

    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        preview,
        priority: dto.priority ?? 2,
      },
    });

    // Let the notifications layer know a task was created.
    await this.notifications.notifyTaskCreated(task);

    return task;
  }

  async completeTask(id: string) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) {
      throw new NotFoundException(`Task ${id} not found`);
    }

    return this.prisma.task.update({
      where: { id },
      data: { status: 'DONE' },
    });
  }
}
