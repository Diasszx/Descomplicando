import { EmailService } from './email.service';
import type { EmailSender, SendEmailInput } from './email-sender.interface';

describe('EmailService', () => {
  it('renderiza e envia convite de ativação sem dados clínicos e com escape HTML', async () => {
    const captured: SendEmailInput[] = [];
    const fakeSender: EmailSender = {
      async send(input) {
        captured.push(input);
        return { sent: true, providerMessageId: 'msg-1' };
      },
    };
    const service = new EmailService(fakeSender);

    const result = await service.sendPatientActivationInvite('mae@exemplo.com', {
      professionalName: 'Dra. <Ana>',
      patientFirstName: 'Lucas',
      activationUrl: 'https://app.fonogames.com.br/ativar-conta?token=secret-token',
      expiresInHours: 72,
    });

    expect(result.sent).toBe(true);
    expect(captured).toHaveLength(1);
    const first = captured[0];
    expect(first?.subject).toContain('Lucas');
    expect(first?.html).toContain('Dra. &lt;Ana&gt;');
    expect(first?.html).not.toContain('Redefinir senha');
    expect(first?.text).toContain('72 horas');
  });

  it('renderiza aviso de expiração de conexão de IA', async () => {
    const captured: SendEmailInput[] = [];
    const service = new EmailService({
      async send(input) {
        captured.push(input);
        return { sent: true };
      },
    });

    await service.sendAiConnectionExpiryWarning('fono@exemplo.com', {
      userName: 'Dra. Carla',
      clientName: 'Muse',
      daysRemaining: 7,
      manageConnectionsUrl: 'https://app.fonogames.com.br/configuracoes/conexoes-ia',
    });

    expect(captured[0]?.subject).toContain('Muse');
    expect(captured[0]?.subject).toContain('7 dias');
  });
});
