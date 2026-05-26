export interface NotificationProvider {
  send(to: string, subject: string, message: string): Promise<void>;
}

export class NotImplementedError extends Error {
  constructor(provider: string) {
    super(`${provider} is not implemented in Phase 1`);
    this.name = 'NotImplementedError';
  }
}
