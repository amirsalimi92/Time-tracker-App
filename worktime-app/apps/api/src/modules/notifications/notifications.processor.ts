import { Processor, Process } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { EmailProvider } from './email.provider';
import { PrismaService } from '../prisma/prisma.service';

export const NOTIFICATIONS_QUEUE = 'notifications';

export interface EmailJobData {
  employeeId: string;
  to: string;
  subject: string;
  body: string;
  type: string;
}

@Processor(NOTIFICATIONS_QUEUE)
export class NotificationsProcessor {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(
    private readonly email: EmailProvider,
    private readonly prisma: PrismaService,
  ) {}

  @Process('send-email')
  async handleSendEmail(job: Job<EmailJobData>) {
    const { to, subject, body, employeeId, type } = job.data;
    try {
      await this.email.send(to, subject, body);
      await this.prisma.notificationLog.create({
        data: {
          employeeId,
          type: type as any,
          channel: 'email',
          status: 'sent',
          payload: { to, subject },
          sentAt: new Date(),
        },
      });
    } catch (err) {
      await this.prisma.notificationLog.create({
        data: {
          employeeId,
          type: type as any,
          channel: 'email',
          status: 'failed',
          payload: { to, subject },
          error: String(err),
        },
      });
      this.logger.error(`Failed to send email to ${to}`, err);
    }
  }
}
