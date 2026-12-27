import { Inject, Injectable } from '@nestjs/common';
import { EMAIL_SENDER_TOKEN, type EmailSender, type SendEmailResult } from './email-sender.interface';
import {
  renderAiConnectionExpiryWarningEmail,
  renderPatientActivationInviteEmail,
  type AiConnectionExpiryWarningTemplateParams,
  type PatientActivationInviteTemplateParams,
} from './templates/email-templates';

@Injectable()
export class EmailService {
  constructor(
    @Inject(EMAIL_SENDER_TOKEN)
    private readonly sender: EmailSender,
  ) {}

  async sendPatientActivationInvite(
    to: string,
    params: PatientActivationInviteTemplateParams,
  ): Promise<SendEmailResult> {
    const rendered = renderPatientActivationInviteEmail(params);
    return this.sender.send({ to, ...rendered });
  }

  async sendAiConnectionExpiryWarning(
    to: string,
    params: AiConnectionExpiryWarningTemplateParams,
  ): Promise<SendEmailResult> {
    const rendered = renderAiConnectionExpiryWarningEmail(params);
    return this.sender.send({ to, ...rendered });
  }
}
