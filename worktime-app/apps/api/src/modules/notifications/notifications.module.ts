import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { NotificationsService } from './notifications.service';
import { NotificationsProcessor, NOTIFICATIONS_QUEUE } from './notifications.processor';
import { EmailProvider } from './email.provider';

@Module({
  imports: [
    BullModule.registerQueue({ name: NOTIFICATIONS_QUEUE }),
  ],
  providers: [NotificationsService, NotificationsProcessor, EmailProvider],
  exports: [NotificationsService],
})
export class NotificationsModule {}
