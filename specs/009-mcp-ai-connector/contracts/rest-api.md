# Contrato: API REST (Conexões de IA, Convites e Extensão de `/patients`)

Todas as rotas abaixo são documentadas no OpenAPI (`apps/api/openapi.json`) via `@nestjs/swagger` + `nestjs-zod` a partir de `packages/shared`, garantindo geração automática para `apps/mobile` via `swagger_parser`.

## 1. Gestão de Conexões de IA (`AiConnectionsModule`)

Protegidas por `FirebaseAuthGuard` + `SessionReadyGuard`. Perfis: `PROFISSIONAL`, `PACIENTE`, `AUTONOMO`.

### `GET /ai-connections`
Lista conexões ativas (e encerradas nos últimos 90 dias, via query `?includeEnded=true`) do usuário autenticado.
```json
{
  "items": [
    {
      "id": "uuid",
      "clientName": "Muse",
      "clientRedirectHost": "muse.example",
      "scopes": ["fono:read", "fono:write"],
      "status": "ACTIVE",
      "createdAt": "2026-12-25T03:00:00.000Z",
      "lastUsedAt": "2026-12-25T04:00:00.000Z",
      "expiresAt": "2027-01-24T04:00:00.000Z",
      "daysUntilExpiry": 30,
      "endedAt": null,
      "endReason": null
    }
  ]
}
```

### `DELETE /ai-connections/:connectionId`
Revoga a conexão do usuário autenticado (`status = REVOKED`, `endReason = USER_REVOKED`).
- **204 No Content** (idempotente se já revogada).
- **404** se não pertencer ao usuário.

### `GET /ai-connections/:connectionId/audit`
Query: `?page=1&pageSize=20` (máx. 50). Retorna ações dos **últimos 90 dias** daquela conexão.
```json
{
  "items": [
    {
      "id": "uuid",
      "toolName": "historico_sessoes_paciente",
      "operation": "READ",
      "patientId": "uuid-ou-null",
      "patientName": "Ana Silva",
      "outcome": "SUCCESS",
      "errorCode": null,
      "createdAt": "2026-12-25T04:05:00.000Z"
    }
  ],
  "total": 12
}
```

---

## 2. Convites de Ativação de Pacientes (`PatientsModule`)

### Alteração aditiva em `POST /patients` (painel do `PROFISSIONAL`)
- Novo campo `activationMethod`: `'INVITE' | 'TEMPORARY_PASSWORD'` (default `'INVITE'`).
- `temporaryPassword`: passa a ser **opcional**; obrigatório apenas quando `activationMethod === 'TEMPORARY_PASSWORD'`.
- Quando `activationMethod === 'INVITE'`:
  - Cria `User` (`firebaseUid: null`, `mustChangePassword: false`) e `Patient` (`activationStatus: 'INVITE_PENDING'`, `creationSource: 'PANEL'`).
  - Dispara o e-mail de convite imediatamente (status do convite: `SENT` ou `SEND_FAILED`).
- `PatientSummary` (retornado em `GET /patients`, `POST /patients`, `PATCH /patients/:id`) ganha:
  - `activationStatus`: `'PENDING_CONFIRMATION' | 'INVITE_PENDING' | 'ACTIVE'`
  - `creationSource`: `'PANEL' | 'AI'`
  - `latestInvite`: `{ status: 'SENT' | 'SEND_FAILED' | 'EXPIRED' | 'ACCEPTED', sentAt, expiresAt } | null`

### `POST /patients/:patientId/invite/confirm` (`PROFISSIONAL`, dono da carteira)
Usado para confirmar (e opcionalmente corrigir o e-mail) de um paciente criado pela IA em `PENDING_CONFIRMATION` (FR-070).
- **Request**: `{ "email"?: "responsavel@exemplo.com" }` (se fornecido e diferente, atualiza `User.email` antes do envio).
- **200**: `{ "patient": PatientSummary, "inviteSent": true | false }`.
- **409** `PATIENT_ALREADY_ACTIVE` se o paciente já estiver `ACTIVE`.
- **409** `EMAIL_ALREADY_REGISTERED` se o novo e-mail já estiver em uso.

### `POST /patients/:patientId/invite/resend` (`PROFISSIONAL`, dono da carteira)
Reenvia o convite para paciente em `INVITE_PENDING` (FR-074). Marca convites `SENT` anteriores como `SUPERSEDED` e emite novo token de 72 h.
- **200**: `{ "patient": PatientSummary, "inviteSent": true | false }`.
- **409** `PATIENT_NOT_INVITE_PENDING`.
- **429** rate limit: máx. 5 reenvios/hora por paciente.

### Rotas públicas de aceite do convite (consumidas por `apps/web` `/ativar-conta`)
Rate limit: 10 req/min por IP. Sem autenticação Firebase.

#### `GET /patient-invites/validate?token=<rawToken>`
- **200**:
```json
{
  "valid": true,
  "patientFirstName": "Ana",
  "professionalName": "Dra. Carla",
  "expiresAt": "2026-12-28T04:00:00.000Z"
}
```
- **200** com `{ "valid": false, "reason": "EXPIRED" | "ALREADY_USED" | "SUPERSEDED" | "INVALID" }` (evita vazar existência de e-mails).

#### `POST /patient-invites/accept`
- **Request**: `{ "token": "<rawToken>", "password": "<PasswordSchema>" }`.
- **Efeitos** (transação + Firebase Admin):
  1. Valida token (`SENT` e `expiresAt > now`).
  2. Cria usuário no Firebase Auth (`email`, `password`, `emailVerified: true`).
  3. Atualiza `User` (`firebaseUid`, `emailVerified: true`, `mustChangePassword: false`), `Patient` (`activationStatus: 'ACTIVE'`) e `PatientActivationInvite` (`status: 'ACCEPTED'`, `acceptedAt: now`).
- **200**: `{ "activated": true, "email": "responsavel@exemplo.com" }`.
- **400/410** `INVITE_INVALID_OR_EXPIRED`.
