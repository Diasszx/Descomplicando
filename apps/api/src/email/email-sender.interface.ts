export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface SendEmailResult {
  sent: boolean;
  providerMessageId?: string;
  errorCode?: string;
}

export interface EmailSender {
  send(input: SendEmailInput): Promise<SendEmailResult>;
}

export const EMAIL_SENDER_TOKEN = Symbol('EMAIL_SENDER_TOKEN');
