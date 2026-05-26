import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { NOTIFICATIONS_QUEUE, EmailJobData } from './notifications.processor';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectQueue(NOTIFICATIONS_QUEUE) private readonly queue: Queue<EmailJobData>,
  ) {}

  async sendEmail(data: EmailJobData): Promise<void> {
    await this.queue.add('send-email', data, { attempts: 3, backoff: 5000 });
  }

  async notifyHoursChanged(employeeId: string, to: string, sessionDate: string): Promise<void> {
    await this.sendEmail({
      employeeId,
      to,
      subject: 'Your work hours have been updated — WorkTime',
      body: `<p>A manager has updated your work hours for <strong>${sessionDate}</strong>. Please review your time records.</p>`,
      type: 'hours_changed',
    });
  }
}
