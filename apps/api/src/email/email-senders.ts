import { Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';
import { env } from '../config/env';
import type { EmailSender, SendEmailInput, SendEmailResult } from './email-sender.interface';

@Injectable()
export class ConsoleEmailSender implements EmailSender {
  private readonly logger = new Logger(ConsoleEmailSender.name);

  async send(input: SendEmailInput): Promise<SendEmailResult> {
    const safeDomain = input.to.includes('@') ? input.to.split('@')[1] : 'unknown';
    this.logger.log(
      `[ConsoleEmailSender] E-mail simulado para *@${safeDomain} | assunto="${input.subject}" (token omitido por segurança)`,
    );
    return {
      sent: true,
      providerMessageId: `console-${Date.now()}`,
    };
  }
}

@Injectable()
export class ResendEmailSender implements EmailSender {
  private readonly logger = new Logger(ResendEmailSender.name);
  private readonly client: Resend | null;

  constructor() {
    this.client = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;
  }

  async send(input: SendEmailInput): Promise<SendEmailResult> {
    if (!this.client) {
      this.logger.error('RESEND_API_KEY não configurada para envio de e-mail.');
      return { sent: false, errorCode: 'RESEND_NOT_CONFIGURED' };
    }

    try {
      const response = await this.client.emails.send({
        from: env.EMAIL_FROM,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });

      if (response.error) {
        this.logger.warn(`Falha no envio Resend: ${response.error.name}`);
        return {
          sent: false,
          errorCode: response.error.name?.slice(0, 60) ?? 'RESEND_ERROR',
        };
      }

      return {
        sent: true,
        providerMessageId: response.data?.id,
      };
    } catch {
      this.logger.error('Exceção ao enviar e-mail via Resend.');
      return { sent: false, errorCode: 'RESEND_NETWORK_ERROR' };
    }
  }
}
