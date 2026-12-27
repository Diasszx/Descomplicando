import { Global, Module } from '@nestjs/common';
import { env } from '../config/env';
import { EMAIL_SENDER_TOKEN } from './email-sender.interface';
import { ConsoleEmailSender, ResendEmailSender } from './email-senders';
import { EmailService } from './email.service';

@Global()
@Module({
  providers: [
    ConsoleEmailSender,
    ResendEmailSender,
    {
      provide: EMAIL_SENDER_TOKEN,
      useFactory: (
        consoleSender: ConsoleEmailSender,
        resendSender: ResendEmailSender,
      ) => (env.EMAIL_PROVIDER === 'resend' ? resendSender : consoleSender),
      inject: [ConsoleEmailSender, ResendEmailSender],
    },
    EmailService,
  ],
  exports: [EmailService, EMAIL_SENDER_TOKEN],
})
export class EmailModule {}
