import { Injectable } from '@nestjs/common';
import { NotificationProvider, NotImplementedError } from './notification.provider';

/** Phase 3 stub — not implemented. Swap EmailProvider for this when ready. */
@Injectable()
export class WhatsAppProvider implements NotificationProvider {
  async send(_to: string, _subject: string, _message: string): Promise<void> {
    throw new NotImplementedError('WhatsAppProvider');
  }
}
