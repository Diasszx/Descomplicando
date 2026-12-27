# Data Model: Conector MCP para Assistentes de IA

**Feature**: `009-mcp-ai-connector` | **Date**: 2026-12-25

Todas as mudanças são **aditivas** (migration Prisma sem `DROP`). Convenções seguem `apps/api/prisma/schema.prisma`: `uuid`, `snake_case` via `@map`, `createdAt`/`updatedAt`.

## Diagrama

```mermaid
erDiagram
  User ||--o{ AiConnection : autoriza
  AiClient ||--o{ AiConnection : recebe
  AiConnection ||--o{ OAuthRefreshToken : possui
  AiConnection ||--o{ OAuthAccessToken : possui
  AiConnection ||--o{ AiAuditLog : registra
  AiClient ||--o{ OAuthAuthorizationRequest : inicia
  OAuthAuthorizationRequest ||--o| OAuthAuthorizationCode : gera
  User ||--o{ AiConsentAcceptance : aceita
  Patient ||--o{ PatientActivationInvite : recebe
  Patient ||--o{ AiAuditLog : "afetado por"
  TherapeuticPlan ||--o{ TherapeuticPlanGame : libera
```

## Enums novos

| Enum | Valores |
|---|---|
| `AiClientStatus` | `ACTIVE`, `BLOCKED` |
| `AiClientRegistrationType` | `DYNAMIC` (RFC 7591), `METADATA_DOCUMENT` (CIMD) |
| `AiConnectionStatus` | `ACTIVE`, `REVOKED`, `EXPIRED` |
| `AiConnectionEndReason` | `USER_REVOKED`, `PASSWORD_CHANGED`, `GLOBAL_LOGOUT`, `ACCOUNT_DEACTIVATED`, `ROLE_CHANGED`, `REPLACED_BY_RECONNECT`, `REFRESH_TOKEN_REUSE`, `CLIENT_BLOCKED`, `IDLE_EXPIRED` |
| `OAuthScope` | `READ` (`fono:read`), `WRITE` (`fono:write`) |
| `AiAuditOperation` | `READ`, `WRITE` |
| `AiAuditOutcome` | `SUCCESS`, `DENIED`, `ERROR` |
| `PatientActivationStatus` | `PENDING_CONFIRMATION` (criado pela IA), `INVITE_PENDING` (convite enviado/expirado/falhou), `ACTIVE` |
| `PatientCreationSource` | `PANEL`, `AI` |
| `PatientInviteStatus` | `SENT`, `SEND_FAILED`, `ACCEPTED`, `SUPERSEDED` (expirado é derivado de `expiresAt < now` com status `SENT`) |

## Entidades novas

### AiClient (`ai_clients`)
| Campo | Tipo | Regras |
|---|---|---|
| id | uuid | PK |
| clientId | string unique | DCR: `fgc_` + aleatório. CIMD: URL HTTPS |
| registrationType | AiClientRegistrationType | |
| clientName | string(120) | sanitizado (sem HTML), exibido no consentimento |
| clientUri / logoUri | string? | só HTTPS |
| redirectUris | string[] | 1–5; `https://` ou loopback; igualdade exata |
| status | AiClientStatus | default `ACTIVE` |
| metadataFetchedAt | DateTime? | cache de CIMD (24 h) |
| registeredFromIp | string? | anti-abuso (hash) |
| createdAt / updatedAt | DateTime | |

### OAuthAuthorizationRequest (`oauth_authorization_requests`)
Pedido pendente entre `/oauth/authorize` e a decisão do usuário no web.
| Campo | Tipo | Regras |
|---|---|---|
| id | uuid | vai na URL do web (`/conectar-ia?request=`) |
| aiClientId | FK AiClient | |
| redirectUri | string | precisa estar em `client.redirectUris` |
| state | string? | ecoado ao cliente |
| codeChallenge | string | obrigatório, método `S256` |
| requestedScopes | OAuthScope[] | `READ` sempre incluído |
| resource | string | precisa ser igual ao `PUBLIC_API_URL/mcp` |
| userId | FK User? | preenchido ao decidir |
| decision | `APPROVED` \| `DENIED`? | |
| expiresAt | DateTime | criação + 10 min; uso único |
| createdAt | DateTime | |

### OAuthAuthorizationCode (`oauth_authorization_codes`)
| Campo | Tipo | Regras |
|---|---|---|
| id | uuid | |
| codeHash | string unique | SHA-256 |
| authorizationRequestId | FK unique | |
| aiConnectionId | FK AiConnection | conexão criada na aprovação |
| expiresAt | DateTime | + 60 s |
| consumedAt | DateTime? | uso único; reuso revoga a conexão |

### AiConnection (`ai_connections`)
| Campo | Tipo | Regras |
|---|---|---|
| id | uuid | |
| userId | FK User | |
| aiClientId | FK AiClient | |
| scopes | OAuthScope[] | |
| roleAtGrant | UserRole | se o role mudar, a conexão é revogada (FR-021) |
| status | AiConnectionStatus | default `ACTIVE` |
| lastUsedAt | DateTime | atualizado no máximo 1×/h |
| expiresAt | DateTime | `lastUsedAt + 30d` (PROFISSIONAL) / `+90d` (demais) |
| expiryWarningSentAt | DateTime? | zerado quando há novo uso |
| endedAt | DateTime? | |
| endReason | AiConnectionEndReason? | |
| createdAt / updatedAt | DateTime | |

**Índices**: `@@index([userId, status])`, `@@index([status, expiresAt])` (job), `@@index([aiClientId])`.
**Invariante**: no máximo uma conexão `ACTIVE` por `(userId, aiClientId)`, garantida por índice único parcial via SQL na migration (`WHERE status = 'ACTIVE'`). Reconectar encerra a anterior com `REPLACED_BY_RECONNECT`.

**Transições de estado**:
```mermaid
stateDiagram-v2
  [*] --> ACTIVE: consentimento aprovado + code trocado
  ACTIVE --> ACTIVE: uso (renova expiresAt)
  ACTIVE --> REVOKED: usuário revoga / evento de segurança / reuso de refresh / reconexão
  ACTIVE --> EXPIRED: job diário (now > expiresAt)
  REVOKED --> [*]
  EXPIRED --> [*]
```

### OAuthRefreshToken (`oauth_refresh_tokens`)
| Campo | Tipo | Regras |
|---|---|---|
| id | uuid | |
| tokenHash | string unique | SHA-256 de `fgrt_...` |
| aiConnectionId | FK | |
| rotatedAt | DateTime? | preenchido ao gerar o sucessor; reuso de token rotacionado revoga a conexão |
| createdAt | DateTime | |

### OAuthAccessToken (`oauth_access_tokens`)
| Campo | Tipo | Regras |
|---|---|---|
| id | uuid | |
| tokenHash | string unique | SHA-256 de `fgat_...` |
| aiConnectionId | FK | |
| expiresAt | DateTime | + 1 h |
| createdAt | DateTime | |

O job remove fisicamente os tokens expirados com mais de 7 dias. Não são dados clínicos.

### AiConsentAcceptance (`ai_consent_acceptances`)
| Campo | Tipo | Regras |
|---|---|---|
| id | uuid | |
| userId | FK User | só PROFISSIONAL |
| termsVersion | string(20) | ex.: `2026-12-v1` |
| acceptedAt | DateTime | |
| @@unique([userId, termsVersion]) | | uma nova versão do termo exige novo aceite |

### AiAuditLog (`ai_audit_logs`)
| Campo | Tipo | Regras |
|---|---|---|
| id | uuid | |
| aiConnectionId | FK | |
| userId | FK User | dono da conexão (desnormalizado para consulta) |
| toolName | string(60) | |
| operation | AiAuditOperation | |
| patientId | FK Patient? | paciente afetado, quando houver |
| outcome | AiAuditOutcome | |
| errorCode | string(60)? | ex.: `WRITE_SCOPE_REQUIRED`, `PATIENT_NOT_FOUND` |
| durationMs | int | |
| createdAt | DateTime | |

**Índices**: `@@index([aiConnectionId, createdAt])`, `@@index([userId, createdAt])`, `@@index([aiConnectionId, toolName, createdAt])` (limite FR-057).
**Regras**: nunca armazena argumentos nem respostas; a UI mostra 90 dias; o job purga registros com mais de 365 dias.

### PatientActivationInvite (`patient_activation_invites`)
| Campo | Tipo | Regras |
|---|---|---|
| id | uuid | |
| patientId | FK Patient | |
| email | string | snapshot do e-mail no envio |
| tokenHash | string unique | SHA-256; token em texto só no e-mail |
| status | PatientInviteStatus | |
| sentByUserId | FK User | profissional que confirmou ou enviou |
| sentAt | DateTime | |
| expiresAt | DateTime | `sentAt + 72h` |
| acceptedAt | DateTime? | |
| failureCode | string(60)? | erro do provedor de e-mail |
| @@index([patientId, sentAt]) | | |

**Regra**: ao reenviar, os convites anteriores `SENT` viram `SUPERSEDED`. Só o mais recente é aceito.

## Entidades alteradas

### Patient (`patients`)
| Campo novo | Tipo | Regras |
|---|---|---|
| activationStatus | PatientActivationStatus | default `ACTIVE` (registros legados não são afetados, FR-077) |
| creationSource | PatientCreationSource | default `PANEL` |
| createdByAiConnectionId | FK AiConnection? | rastreabilidade |

**Transições de ativação**:
```mermaid
stateDiagram-v2
  [*] --> PENDING_CONFIRMATION: cadastrar_paciente (IA)
  [*] --> INVITE_PENDING: cadastro no painel (convite)
  [*] --> ACTIVE: cadastro no painel (senha temporária)
  PENDING_CONFIRMATION --> INVITE_PENDING: profissional confere e confirma
  INVITE_PENDING --> INVITE_PENDING: reenvio (novo token)
  INVITE_PENDING --> ACTIVE: responsável aceita convite
```

### User (`users`)
Sem colunas novas. Para pacientes em `PENDING_CONFIRMATION`/`INVITE_PENDING`, `firebaseUid` fica `null` até o aceite (R7). `email` permanece único e pode ser corrigido pelo profissional antes do envio.

### TherapeuticPlanGame (`therapeutic_plan_games`)
| Campo novo | Tipo | Regras |
|---|---|---|
| releasedLevelNumber | Int? | nível inicial prescrito (FR-053) |
| removedAt | DateTime? | soft delete (FR-054); consultas de "jogos liberados" filtram `removedAt IS NULL` |
| removedByUserId | FK User? | auditoria |

## Validações-chave (Zod em `packages/shared`)

- `redirect_uri`: URL válida; `https:` ou `http:` em `127.0.0.1`/`localhost`; sem fragmento.
- `code_verifier`: 43–128 caracteres `[A-Za-z0-9-._~]`; `code_challenge_method` só `S256`.
- `scope`: subconjunto de `fono:read fono:write`; `fono:read` é adicionado se ausente.
- Tools: datas `YYYY-MM-DD`; período máximo de 366 dias; paginação de até 50 itens; identificadores `uuid`.
- Convite: senha segue o `PasswordSchema` existente; e-mail segue o `NormalizedEmailSchema`.
