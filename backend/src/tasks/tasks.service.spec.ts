import { Test, TestingModule } from '@nestjs/testing';
import { TasksService } from './tasks.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotFoundException } from '@nestjs/common';

describe('TasksService', () => {
  let service: TasksService;
  let prisma: PrismaService;
  let notifications: NotificationsService;

  const mockPrismaService = {
    task: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockNotificationsService = {
    notifyTaskCreated: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: NotificationsService, useValue: mockNotificationsService },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
    prisma = module.get<PrismaService>(PrismaService);
    notifications = module.get<NotificationsService>(NotificationsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createTask', () => {
    it('should successfully create a task without a description', async () => {
      const dto = {
        title: 'Task without description',
        priority: 2,
      };

      const mockCreatedTask = {
        id: 'some-uuid',
        title: dto.title,
        description: null,
        preview: null,
        priority: dto.priority,
        status: 'TODO',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.task.create.mockResolvedValue(mockCreatedTask);
      mockNotificationsService.notifyTaskCreated.mockResolvedValue('New task created: "Task without description" (priority 2)');

      const result = await service.createTask(dto);

      expect(prisma.task.create).toHaveBeenCalledWith({
        data: {
          title: dto.title,
          description: null,
          preview: null,
          priority: 2,
        },
      });
      expect(notifications.notifyTaskCreated).toHaveBeenCalledWith(mockCreatedTask);
      expect(result).toEqual(mockCreatedTask);
    });

    it('should successfully create a task with a description and generate a preview', async () => {
      const dto = {
        title: 'Task with description',
        description: ' This is a description  with multiple   spaces. ',
        priority: 3,
      };

      const mockCreatedTask = {
        id: 'some-uuid',
        title: dto.title,
        description: dto.description,
        preview: 'This is a description with multiple spaces.',
        priority: dto.priority,
        status: 'TODO',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.task.create.mockResolvedValue(mockCreatedTask);
      mockNotificationsService.notifyTaskCreated.mockResolvedValue('New task created: "Task with description" (priority 3)');

      const result = await service.createTask(dto);

      expect(prisma.task.create).toHaveBeenCalledWith({
        data: {
          title: dto.title,
          description: dto.description,
          preview: 'This is a description with multiple spaces.',
          priority: 3,
        },
      });
      expect(notifications.notifyTaskCreated).toHaveBeenCalledWith(mockCreatedTask);
      expect(result).toEqual(mockCreatedTask);
    });
  });

  describe('completeTask', () => {
    it('should mark an existing task as complete (status DONE)', async () => {
      const taskId = 'existing-uuid';
      const existingTask = {
        id: taskId,
        title: 'Test Task',
        description: 'Test Description',
        preview: 'Test Description',
        priority: 2,
        status: 'TODO',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const updatedTask = {
        ...existingTask,
        status: 'DONE',
      };

      mockPrismaService.task.findUnique.mockResolvedValue(existingTask);
      mockPrismaService.task.update.mockResolvedValue(updatedTask);

      const result = await service.completeTask(taskId);

      expect(prisma.task.findUnique).toHaveBeenCalledWith({ where: { id: taskId } });
      expect(prisma.task.update).toHaveBeenCalledWith({
        where: { id: taskId },
        data: { status: 'DONE' },
      });
      expect(result.status).toBe('DONE');
      expect(result).toEqual(updatedTask);
    });

    it('should throw NotFoundException if task does not exist', async () => {
      const taskId = 'non-existent-uuid';
      mockPrismaService.task.findUnique.mockResolvedValue(null);

      await expect(service.completeTask(taskId)).rejects.toThrow(NotFoundException);
      expect(prisma.task.findUnique).toHaveBeenCalledWith({ where: { id: taskId } });
      expect(prisma.task.update).not.toHaveBeenCalled();
    });
  });
});
