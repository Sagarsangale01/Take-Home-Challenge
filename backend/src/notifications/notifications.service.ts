import { Injectable } from '@nestjs/common';

@Injectable()
export class NotificationsService {
  // Most recent notifications, newest first. Surfaced at GET /api/notifications.
  private readonly recent: string[] = [];

  // Build a human-readable notification using task details.
  async notifyTaskCreated(task: { title: string; priority: number }) {
    const message = `New task created: "${task.title}" (priority ${task.priority})`;
    this.recent.unshift(message);
    return message;
  }

  list() {
    return this.recent;
  }
}
