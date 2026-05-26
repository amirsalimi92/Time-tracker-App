import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import type { NotificationProvider } from './notification.provider';

@Injectable()
export class EmailProvider implements NotificationProvider {
  private readonly logger = new Logger(EmailProvider.name);
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  async send(to: string, subject: string, message: string): Promise<void> {
    await this.transporter.sendMail({
      from: process.env.SMTP_FROM ?? 'WorkTime App <noreply@example.com>',
      to,
      subject,
      html: message,
    });
    this.logger.log(`Email sent to ${to}: ${subject}`);
  }
}
