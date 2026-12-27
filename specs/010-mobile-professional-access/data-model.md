# Data Model (Client State & Generated Contracts): Acesso de Profissionais no Mobile

**Feature**: `010-mobile-professional-access` | **Date**: 2026-12-25

Não há novas tabelas de banco de dados — toda a persistência já existe no PostgreSQL (incluindo as tabelas adicionadas na `009-mcp-ai-connector`). Este documento modela os **estados locais do app Flutter** e os **contratos gerados** consumidos via OpenAPI.

## 1. Estados de Autenticação (`AuthState`)

```mermaid
stateDiagram-v2
  [*] --> AuthChecking
  AuthChecking --> AuthUnauthenticated: sem sessão
  AuthChecking --> AuthAuthenticated: nextStep == READY (PACIENTE/AUTONOMO/PROFISSIONAL)
  AuthUnauthenticated --> AuthRequiresEmailVerification: nextStep == VERIFY_EMAIL
  AuthUnauthenticated --> AuthRequiresPasswordChange: nextStep == CHANGE_PASSWORD
  AuthUnauthenticated --> AuthRequiresMfaSetup: nextStep == MFA_SETUP
  AuthUnauthenticated --> AuthRequiresMfaVerify: nextStep == MFA_VERIFY
  AuthUnauthenticated --> AuthRoleBlocked: role == ADMIN
  AuthRequiresMfaSetup --> AuthAuthenticated: POST /auth/mfa/verify OK
  AuthRequiresMfaVerify --> AuthAuthenticated: POST /auth/mfa/verify OK
```

- `AuthRequiresMfaSetup(session)`: profissional (ou usuário com MFA pendente) precisa configurar autenticador TOTP.
- `AuthRequiresMfaVerify(session)`: conta com MFA ativo precisa informar código de 6 dígitos.
- `AuthRoleBlocked(message)`: exclusivo para `ADMIN`.

## 2. Estado de Contexto Clínico (`ClinicalContextState`)

Mantido em memória pelo `clinicalContextProvider` (Riverpod) e zerado automaticamente em `logout` ou timeout de 30 minutos:

| Campo | Tipo | Regra |
|---|---|---|
| `selectedPatient` | `PatientSummary?` (modelo gerado) | `null` = **Modo Teste Livre** (`TESTE_PROFISSIONAL_AUTONOMO`); preenchido = **Atendendo paciente** (`CLINICA_PRESENCIAL`) |
| `isSessionLocked` | `bool` (default `false`) | Só pode ser `true` quando `selectedPatient != null` |
| `isGameInProgress` | `bool` (default `false`) | Bloqueia troca/saída de paciente no `ClinicalContextBanner` durante uma partida ativa |

**Transições de trava de sessão**:
```mermaid
stateDiagram-v2
  [*] --> TesteLivre: login PROFISSIONAL
  TesteLivre --> AtendendoPaciente: selecionar paciente
  AtendendoPaciente --> AtendendoTravado: ativar "Travar tela na sessão"
  AtendendoTravado --> AtendendoPaciente: desbloqueio local_auth (biometria/PIN) ou senha
  AtendendoPaciente --> TesteLivre: encerrar contexto (se !isGameInProgress)
  AtendendoTravado --> TesteLivre: logout / timeout 30 min
```

## 3. Modelos Gerados Consumidos (`lib/core/api/generated/`)

Zero DTOs manuais. Todos os modelos abaixo são gerados de `apps/api/openapi.json` via `swagger_parser`:
- **Auth / MFA**: `MfaSetupResponseDto`, `TotpCodeRequestDto`, `AuthSessionResponseDto`.
- **Patients & Invites**: `PatientsListResponseDto`, `PatientSummaryDto` (inclui `activationStatus`, `creationSource`, `latestInvite`), `CreatePatientRequestDto`, `UpdatePatientRequestDto`, `ConfirmPatientInviteRequestDto`, `PatientInviteActionResponseDto`.
- **Games & Sessions**: `GamesCatalogResponseDto`, `CreateGameSessionRequestDto` (`patientId` preenchido quando em contexto clínico, `null` no Modo Teste), `GameSessionsHistoryResponseDto`.
- **AI Connections**: `AiConnectionsListResponseDto`, `AiConnectionSummaryDto`, `AiConnectionAuditListResponseDto`, `AiAuditLogEntryDto`.
