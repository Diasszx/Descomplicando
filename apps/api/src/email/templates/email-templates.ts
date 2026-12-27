function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface PatientActivationInviteTemplateParams {
  professionalName: string;
  patientFirstName: string;
  activationUrl: string;
  expiresInHours: number;
}

export function renderPatientActivationInviteEmail(
  params: PatientActivationInviteTemplateParams,
): { subject: string; html: string; text: string } {
  const professional = escapeHtml(params.professionalName);
  const patient = escapeHtml(params.patientFirstName);
  const url = escapeHtml(params.activationUrl);

  const subject = `${params.professionalName} convidou ${params.patientFirstName} para o FonoGames`;
  const text = [
    `Olá!`,
    ``,
    `${params.professionalName} cadastrou ${params.patientFirstName} no FonoGames.`,
    `Para criar sua senha e ativar a conta, acesse o link abaixo:`,
    params.activationUrl,
    ``,
    `Este link é de uso único e válido por ${params.expiresInHours} horas.`,
    `Se o link expirar, solicite um novo convite ao profissional.`,
    `Se você não reconhece este convite, ignore este e-mail.`,
  ].join('\n');

  const html = `<!doctype html>
<html lang="pt-BR">
  <body style="font-family: Inter, Arial, sans-serif; color: #2D3F54; background: #F8FAFC; padding: 24px;">
    <div style="max-width: 560px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; padding: 32px; border: 1px solid #E2E8F0;">
      <h1 style="margin: 0 0 16px; font-size: 20px; color: #004C94;">Convite para o FonoGames</h1>
      <p style="margin: 0 0 16px; line-height: 1.5;">
        <strong>${professional}</strong> cadastrou <strong>${patient}</strong> no FonoGames.
      </p>
      <p style="margin: 0 0 24px; line-height: 1.5;">
        Clique no botão abaixo para criar sua senha e ativar o acesso:
      </p>
      <p style="margin: 0 0 24px;">
        <a href="${url}" style="display: inline-block; background: #004C94; color: #FFFFFF; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: 600;">
          Criar minha senha e ativar conta
        </a>
      </p>
      <p style="margin: 0 0 12px; font-size: 13px; color: #64748B;">
        Este link é de uso único e expira em ${params.expiresInHours} horas. Se expirar, peça um novo convite ao profissional.
      </p>
      <p style="margin: 0; font-size: 12px; color: #94A3B8;">
        Se você não reconhece este convite, pode ignorar este e-mail com segurança.
      </p>
    </div>
  </body>
</html>`;

  return { subject, html, text };
}

export interface AiConnectionExpiryWarningTemplateParams {
  userName: string;
  clientName: string;
  daysRemaining: number;
  manageConnectionsUrl: string;
}

export function renderAiConnectionExpiryWarningEmail(
  params: AiConnectionExpiryWarningTemplateParams,
): { subject: string; html: string; text: string } {
  const userName = escapeHtml(params.userName);
  const clientName = escapeHtml(params.clientName);
  const manageUrl = escapeHtml(params.manageConnectionsUrl);

  const subject = `Sua conexão com ${params.clientName} no FonoGames expira em ${params.daysRemaining} dias`;
  const text = [
    `Olá, ${params.userName}!`,
    ``,
    `Sua conexão com a IA ${params.clientName} no FonoGames está sem uso e expira em ${params.daysRemaining} dias por segurança.`,
    `Para mantê-la ativa, basta usar o FonoGames pela IA normalmente antes desse prazo.`,
    `Para gerenciar ou revogar suas conexões, acesse: ${params.manageConnectionsUrl}`,
  ].join('\n');

  const html = `<!doctype html>
<html lang="pt-BR">
  <body style="font-family: Inter, Arial, sans-serif; color: #2D3F54; background: #F8FAFC; padding: 24px;">
    <div style="max-width: 560px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; padding: 32px; border: 1px solid #E2E8F0;">
      <h1 style="margin: 0 0 16px; font-size: 20px; color: #004C94;">Conexão de IA próxima da expiração</h1>
      <p style="margin: 0 0 16px; line-height: 1.5;">
        Olá, <strong>${userName}</strong>! Sua conexão com <strong>${clientName}</strong> está sem uso e será encerrada automaticamente em <strong>${params.daysRemaining} dias</strong> por segurança.
      </p>
      <p style="margin: 0 0 24px; line-height: 1.5;">
        Para mantê-la ativa, basta fazer qualquer consulta pela IA antes dessa data.
      </p>
      <p style="margin: 0;">
        <a href="${manageUrl}" style="display: inline-block; background: #004C94; color: #FFFFFF; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: 600;">
          Gerenciar Conexões de IA
        </a>
      </p>
    </div>
  </body>
</html>`;

  return { subject, html, text };
}
