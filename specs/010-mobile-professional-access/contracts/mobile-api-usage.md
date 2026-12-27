# Contrato: Consumo de Endpoints REST pelo App Mobile (OpenAPI → Dart)

Todas as operações abaixo são consumidas via clients Retrofit gerados em `apps/mobile/lib/core/api/generated/` a partir de `apps/api/openapi.json`.

## 1. Autenticação, MFA e Biometria (`AuthClient`)

| Operação | Endpoint | Uso no Mobile |
|---|---|---|
| Sincronizar / consultar sessão | `POST /auth/sync`, `GET /auth/me` | Determina `role` e `nextStep` (`MFA_SETUP`, `MFA_VERIFY`, `READY`) |
| Iniciar setup MFA | `POST /auth/mfa/setup` | Retorna `secret`, `otpauthUrl` (para `qr_flutter`) e `issuer` |
| Validar código TOTP (6 dígitos) | `POST /auth/mfa/verify` | Conclui setup ou verificação; transita `nextStep` para `READY` |
| Registrar biometria | `POST /auth/biometric/register` | Habilitado após `nextStep == READY` (inclusive para `PROFISSIONAL`) |
| Desafio / verificação biométrica | `POST /auth/biometric/challenge`, `POST /auth/biometric/verify` | Reentrada rápida no dispositivo confiável |

## 2. Carteira de Pacientes e Convites (`PatientsClient`)

| Operação | Endpoint | Uso no Mobile |
|---|---|---|
| Listar carteira | `GET /patients` | Aba `Pacientes` (busca/filtro local + status de ativação/meta semanal) |
| Cadastrar paciente | `POST /patients` | `activationMethod: 'INVITE'` (padrão) ou `'TEMPORARY_PASSWORD'` |
| Editar paciente | `PATCH /patients/:patientId` | Atualiza dados, jogos liberados e meta semanal |
| Confirmar convite (IA) | `POST /patients/:patientId/invite/confirm` | Confere/corrige `email` e dispara convite para paciente `PENDING_CONFIRMATION` |
| Reenviar convite | `POST /patients/:patientId/invite/resend` | Reenvia convite e invalida links anteriores |

## 3. Jogos e Sessões Clínicas (`GamesClient`)

| Operação | Endpoint | Uso no Mobile |
|---|---|---|
| Catálogo | `GET /games` | Aba `Jogos` (catálogo completo em Modo Teste; destaque nos jogos do plano quando atendendo paciente) |
| Iniciar / finalizar sessão | `POST /games/sessions`, `POST /games/sessions/:id/attempts`, `PATCH /games/sessions/:id/finish` | Envia `patientId` do `clinicalContextProvider` (`null` = `TESTE_PROFISSIONAL_AUTONOMO`, preenchido = `CLINICA_PRESENCIAL`) |
| Histórico de sessões | `GET /games/sessions/history?patientId=...` | Aba `Progresso` do paciente ativo (ou do profissional em Modo Teste) |

## 4. Conexões de IA (`AiConnectionsClient`)

| Operação | Endpoint | Uso no Mobile |
|---|---|---|
| Listar conexões | `GET /ai-connections?includeEnded=true` | Tela `Conexões de IA` (acessível em `Perfil` para `PROFISSIONAL`, `PACIENTE` e `AUTONOMO`) |
| Histórico 90 dias | `GET /ai-connections/:connectionId/audit` | Bottom sheet de auditoria por conexão |
| Revogar conexão | `DELETE /ai-connections/:connectionId` | Revogação imediata com confirmação visual |
