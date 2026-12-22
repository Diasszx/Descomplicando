# API Contracts: Patients (`apps/api/src/patients`)

Todas as rotas abaixo exigem:
- Header `Authorization: Bearer <Firebase ID Token>`
- Guards: `FirebaseAuthGuard`, `SessionReadyGuard`, `RolesGuard`
- Role permitida: `PROFISSIONAL`

---

## 1. `GET /patients`

Lista todos os pacientes ativos (`deletedAt: null`) vinculados exclusivamente ao `professionalId` do fonoaudiólogo autenticado, incluindo o plano terapêutico ativo mais recente e os jogos reais liberados (`isActive: true`, `deletedAt: null`).

### Response `200 OK` (`PatientsListResponseSchema`)

```json
{
  "items": [
    {
      "id": "uuid",
      "userId": "uuid",
      "name": "Pedro Henrique de Souza",
      "email": "pedro.souza@paciente.fonogames.com",
      "birthDate": "2019-05-15",
      "ageGroup": "Escolar (6-9)",
      "activePlanId": "uuid",
      "activePlanStatus": "ACTIVE",
      "lastLoginAt": null,
      "createdAt": "2026-12-22T14:00:00.000Z",
      "releasedGames": [
        {
          "id": "uuid",
          "slug": "associacao-som-imagem",
          "name": "Associação Som-Imagem",
          "categoryLabel": "Discriminação Auditiva",
          "mechanicType": "ASSOCIACAO",
          "levelsCount": 3
        }
      ]
    }
  ]
}
```

### Error Responses
- `401 Unauthorized`: token ausente, inválido ou revogado
- `403 Forbidden`: usuário autenticado não possui role `PROFISSIONAL`

---

## 2. `POST /patients`

Cadastra um novo paciente vinculado ao profissional autenticado, provisiona credenciais de acesso no Firebase Auth (`emailVerified: true`), registra o usuário com `role: 'PACIENTE'` e `mustChangePassword: true` no PostgreSQL, cria o plano terapêutico ativo e libera apenas os jogos existentes e ativos informados em `gameIds`.

### Request Body (`CreatePatientRequestSchema`)

```json
{
  "name": "Pedro Henrique de Souza",
  "birthDate": "2019-05-15",
  "ageGroup": "Escolar (6-9)",
  "email": "pedro.souza@paciente.fonogames.com",
  "temporaryPassword": "Fono@1234",
  "gameIds": ["uuid-do-jogo-ativo"]
}
```

### Response `201 Created` (`CreatePatientResponseSchema`)

```json
{
  "patient": {
    "id": "uuid",
    "userId": "uuid",
    "name": "Pedro Henrique de Souza",
    "email": "pedro.souza@paciente.fonogames.com",
    "birthDate": "2019-05-15",
    "ageGroup": "Escolar (6-9)",
    "activePlanId": "uuid",
    "activePlanStatus": "ACTIVE",
    "lastLoginAt": null,
    "createdAt": "2026-12-22T14:00:00.000Z",
    "releasedGames": [
      {
        "id": "uuid-do-jogo-ativo",
        "slug": "associacao-som-imagem",
        "name": "Associação Som-Imagem",
        "categoryLabel": "Discriminação Auditiva",
        "mechanicType": "ASSOCIACAO",
        "levelsCount": 3
      }
    ]
  }
}
```

### Error Responses
- `400 Bad Request`: falha de validação Zod ou um ou mais `gameIds` inexistentes/inativos
- `401 Unauthorized`: sessão inválida ou expirada
- `403 Forbidden`: perfil diferente de `PROFISSIONAL`
- `409 Conflict`: e-mail já cadastrado no PostgreSQL ou no Firebase Auth

---

## 3. `GET /patients/context-options` (Existente — preservado)

Continua retornando `ClinicalPatientsContextResponseSchema` para o seletor de contexto clínico em `ActivePatientBanner`. Após `POST /patients`, o frontend invalida tanto `['patients', 'list']` quanto `['patients', 'context-options']`.
