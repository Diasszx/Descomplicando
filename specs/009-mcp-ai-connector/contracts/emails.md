# Contrato: E-mails Transacionais (`EmailModule`)

**Provedor**: Resend (`EMAIL_PROVIDER=resend` em staging/prod; `console` em dev/test, sem logar o token).
**Idioma**: Português do Brasil (PT-BR).
**Privacidade**: nunca incluir dados clínicos, diagnóstico, plano terapêutico, CPF ou senhas no corpo do e-mail (FR-072).

## 1. Convite de Ativação de Paciente (`patient-activation-invite`)

- **Disparo**: cadastro pelo painel (`activationMethod = INVITE`), confirmação humana de paciente criado pela IA, ou reenvio manual.
- **Assunto**: `{{professionalName}} convidou {{patientFirstName}} para o FonoGames`
- **Variáveis**:
  - `professionalName` (ex.: `Dra. Carla Mendes`)
  - `patientFirstName` (primeiro nome do paciente)
  - `activationUrl` (`${WEB_APP_URL}/ativar-conta?token=<rawToken>`)
  - `expiresInHours` (`72`)
- **Conteúdo obrigatório**:
  - Explicação clara de que o fonoaudiólogo cadastrou o paciente no FonoGames.
  - Botão/link principal: **Criar minha senha e ativar conta**.
  - Aviso de validade de **72 horas** e orientação para falar com o profissional se o link expirar.
  - Nota de segurança: "Se você não reconhece este convite, ignore este e-mail."

## 2. Aviso de Expiração de Conexão de IA (`ai-connection-expiry-warning`)

- **Disparo**: job diário quando `expiresAt - now <= AI_CONNECTION_EXPIRY_WARNING_DAYS` (padrão 7 dias) e `expiryWarningSentAt IS NULL` (FR-008a).
- **Canais**: e-mail para o usuário + push FCM quando o usuário possuir `NotificationDeviceToken` ativo.
- **Assunto**: `Sua conexão com {{clientName}} no FonoGames expira em {{daysRemaining}} dias`
- **Variáveis**:
  - `userName`
  - `clientName` (ex.: `Muse`)
  - `daysRemaining` (`7`)
  - `manageConnectionsUrl` (`${WEB_APP_URL}/configuracoes/conexoes-ia`)
- **Conteúdo obrigatório**:
  - Explicar que a conexão está sem uso e será encerrada automaticamente por segurança.
  - Como manter ativa: basta usar a IA normalmente antes da data limite.
  - Link para gerenciar ou revogar conexões em **Conexões de IA**.
