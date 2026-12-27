# Research: Acesso de Profissionais no Aplicativo Mobile

**Feature**: `010-mobile-professional-access` | **Date**: 2026-12-25 | **Plan**: [plan.md](./plan.md)

---

## R1. Desbloqueio de `PROFISSIONAL` e MFA TOTP no `apps/mobile`

- **Decision**: Remover o bloqueio de `PROFISSIONAL` em `AuthController` / `AuthState` (mantendo `AuthRoleBlocked` exclusivo para `ADMIN`) e substituir `AuthRequiresMfaUnsupported` por dois estados nativos: `AuthRequiresMfaSetup` e `AuthRequiresMfaVerify`.
  - `MFA_SETUP`: chama `POST /auth/mfa/setup` (client gerado), exibe QR Code (`qr_flutter: ^4.1.0`) + chave secreta copiável (`Clipboard.setData`) + campo de 6 dígitos que chama `POST /auth/mfa/verify`.
  - `MFA_VERIFY`: exibe campo de 6 dígitos que chama `POST /auth/mfa/verify`.
  - Após verificação bem-sucedida, recarrega `/auth/me` (que retorna `nextStep = READY`) e, se elegível, oferece opt-in biométrico.
- **Rationale**: reutiliza 100% dos endpoints MFA já em produção no `apps/api`, mantendo conformidade estrita com a Constituição (MFA obrigatório para `PROFISSIONAL`). Também desbloqueia contas `PACIENTE`/`AUTONOMO` com MFA opcional ativo pela web.
- **Alternatives considered**: abrir WebView para MFA no portal web (rejeitado por UX ruim e risco de sessão dessincronizada).

## R2. Login Biométrico após MFA para `PROFISSIONAL`

- **Decision**: Reutilizar `BiometricAuthGateway` e os endpoints `/auth/biometric/*` já existentes. O fluxo de opt-in biométrico só é oferecido quando `session.nextStep == READY` (ou seja, após MFA verificado para `PROFISSIONAL`). No backend (`BiometricAuthService.verifyChallenge`), garantir que quando o usuário for `PROFISSIONAL`, a verificação biométrica de uma credencial registrada após MFA crie/valide a sessão MFA correspondente para o novo `firebaseAuthTime` (ou o custom token assinado marque o login como confiável no aparelho).
- **Rationale**: garante que o profissional não precise digitar senha + 6 dígitos toda vez que reabrir o app no próprio celular, preservando o timeout de inatividade de 30 minutos (`InactivityTracker`) e a revogação em caso de reset de MFA ou troca de senha.
- **Alternatives considered**: pedir TOTP após biometria (anula o benefício da biometria).

## R3. Shell Profissional, Contexto Clínico e Trava de Sessão

- **Decision**: Criar `ProfessionalShellPage` (4 abas: `Pacientes`, `Jogos`, `Progresso`, `Perfil`) separada de `PatientShellPage` (3 abas intactas para `PACIENTE`/`AUTONOMO`), selecionada automaticamente pelo `role` autenticado no router (`go_router`).
  - Estado global Riverpod: `clinicalContextProvider` (`ClinicalContextState`: `selectedPatient: PatientSummary?`, `isSessionLocked: bool`, `isGameInProgress: bool`).
  - **Banner fixo no topo** (`ClinicalContextBanner`): exibe "Modo Teste Livre" ou "Atendendo: [Nome]" com ação de alternar/limpar (desabilitada quando `isGameInProgress == true`).
  - **Trava de tela na sessão do paciente**: quando `isSessionLocked == true`, tentar trocar de aba para `Pacientes`/`Perfil` ou sair do contexto do paciente aciona `LocalAuthentication().authenticate(...)` (`local_auth`, já no `pubspec.yaml`, permitindo biometria ou PIN/padrão do SO via `biometricOnly: false`). Caso o aparelho não tenha bloqueio configurado no SO, oferece diálogo de confirmação com a senha da conta.
- **Rationale**: protege a privacidade dos demais pacientes da carteira quando o aparelho é entregue à criança em consultório, sem exigir APIs de Kiosk/MDM proprietárias.

## R4. Sincronização de Contratos via OpenAPI (`swagger_parser`)

- **Decision**: Adicionar DTOs `@nestjs/swagger` explícitos na API para `AiConnectionsController` (`GET /ai-connections`, `DELETE /ai-connections/:id`, `GET /ai-connections/:id/audit`) e para as novas ações em `PatientsController` (`POST /patients/:id/invite/confirm`, `POST /patients/:id/invite/resend`), rodar `pnpm --filter @fono/api openapi:generate`, e em `apps/mobile` rodar `dart run swagger_parser` + `dart run build_runner build --delete-conflicting-outputs`.
  - Migrar `apps/mobile/lib/features/ai_connections/` (criado na 009) para consumir exclusivamente o client gerado, cumprindo 100% o guardrail "zero DTOs manuais em Dart".
- **Rationale**: garante tipagem ponta a ponta entre `packages/shared` → `apps/api/openapi.json` → `apps/mobile/lib/core/api/generated/`.

## R5. Cadastro/Edição de Pacientes e Confirmação de Convites no Mobile

- **Decision**: Criar feature `apps/mobile/lib/features/patients/` usando o `PatientsClient` gerado:
  - Listagem com busca por nome + filtro de pendências (`Todos` / `Aguardando confirmação` / `Convite pendente`).
  - Cartão com `ActivationStatusBadge`, ação de 1 toque **Confirmar e enviar convite** (com modal para revisar/corrigir e-mail do paciente criado pela IA) e **Reenviar convite**.
  - Formulário modal/página de cadastro e edição de paciente (nome, data de nascimento, faixa etária, e-mail, modo de ativação: convite padrão vs. senha temporária opcional, seleção de jogos ativos do catálogo e meta semanal).
- **Rationale**: paridade completa com o portal web, permitindo ao profissional confirmar pacientes criados pelo Muse/Claude em menos de 30 segundos pelo celular (SC-005).
