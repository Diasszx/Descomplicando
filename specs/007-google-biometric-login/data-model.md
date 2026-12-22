# Data Model: Login com Google e Acesso Rápido por Biometria

**Feature**: `007-google-biometric-login` | **Date**: 2026-12-22

---

## 1. Novas Tabelas PostgreSQL (Prisma Schema — `apps/api/prisma/schema.prisma`)

### 1.1 `BiometricCredentialStatus` (Enum)
- `ACTIVE`
- `REVOKED`

### 1.2 `UserBiometricCredential` (`@@map("user_biometric_credentials")`)

Armazena exclusivamente a chave pública ECDSA P-256 registrada para um dispositivo específico de um usuário. Nunca armazena segredos privados ou dados biométricos.

| Campo | Tipo Prisma | Restrições / Regras |
| :--- | :--- | :--- |
| `id` | `String @id @default(uuid()) @db.Uuid` | Identificador da credencial (`credentialId`) |
| `userId` | `String @map("user_id") @db.Uuid` | FK para `User.id` (`onDelete: Cascade`), indexado |
| `publicKeySpki` | `String @map("public_key_spki") @db.Text` | Chave pública ECDSA P-256 em Base64 SPKI (DER) |
| `deviceLabel` | `String @map("device_label") @db.VarChar(120)` | Nome amigável do dispositivo (sanitizado via Zod) |
| `platform` | `String @db.VarChar(20)` | `ANDROID` ou `IOS` |
| `status` | `BiometricCredentialStatus @default(ACTIVE)` | `ACTIVE` ou `REVOKED` (soft revoke — sem hard delete) |
| `lastUsedAt` | `DateTime? @map("last_used_at") @db.Timestamptz(6)` | Atualizado a cada login biométrico bem-sucedido |
| `revokedAt` | `DateTime? @map("revoked_at") @db.Timestamptz(6)` | Preenchido ao revogar na aba Perfil ou em troca/invalidação |
| `createdAt` | `DateTime @default(now()) @map("created_at") @db.Timestamptz(6)` | Timestamp de criação |
| `updatedAt` | `DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)` | Timestamp de atualização |

**Relações**: `user User @relation(fields: [userId], references: [id], onDelete: Cascade)` + `challenges UserBiometricChallenge[]`.

### 1.3 `UserBiometricChallenge` (`@@map("user_biometric_challenges")`)

Desafios criptográficos efêmeros de uso único (anti-replay) para o protocolo Challenge-Response.

| Campo | Tipo Prisma | Restrições / Regras |
| :--- | :--- | :--- |
| `id` | `String @id @default(uuid()) @db.Uuid` | Identificador do desafio (`challengeId`) |
| `credentialId` | `String @map("credential_id") @db.Uuid` | FK para `UserBiometricCredential.id` (`onDelete: Cascade`), indexado |
| `challenge` | `String @db.VarChar(128)` | Nonce aleatório de 32 bytes codificado em Base64URL |
| `expiresAt` | `DateTime @map("expires_at") @db.Timestamptz(6)` | `now + 120 segundos` (TTL 2 min) |
| `usedAt` | `DateTime? @map("used_at") @db.Timestamptz(6)` | Marcado atomicamente na verificação (impede replay) |
| `createdAt` | `DateTime @default(now()) @map("created_at") @db.Timestamptz(6)` | Timestamp de emissão |

---

## 2. Schemas Zod Compartilhados (`packages/shared/src/auth/biometric-auth.schema.ts`)

| Schema | Campos e Validações |
| :--- | :--- |
| `RegisterBiometricCredentialRequestSchema` | `publicKeySpki: string (min 64, max 512, base64)`, `deviceLabel: string (min 1, max 120, trim + sanitize)`, `platform: enum('ANDROID', 'IOS')` |
| `BiometricCredentialResponseSchema` | `credentialId: uuid`, `deviceLabel: string`, `platform: enum('ANDROID', 'IOS')`, `status: enum('ACTIVE', 'REVOKED')`, `createdAt: datetime`, `lastUsedAt: datetime.nullable()` |
| `CreateBiometricChallengeRequestSchema` | `credentialId: uuid` |
| `CreateBiometricChallengeResponseSchema` | `challengeId: uuid`, `challenge: string`, `expiresAt: datetime` |
| `VerifyBiometricChallengeRequestSchema` | `credentialId: uuid`, `challengeId: uuid`, `signature: string (min 64, max 512, base64)` |
| `VerifyBiometricChallengeResponseSchema` | `customToken: string (min 20)`, `session: AuthSessionResponseSchema` |

---

## 3. Cofre Local Seguro no Flutter (`flutter_secure_storage`)

Nenhum DTO de API manual é criado em Dart. O cofre local (`BiometricSecureStorage`) persiste exclusivamente o material criptográfico local do dispositivo e a preferência de convite:

- `fono_biometric_enrollment` (JSON):
  - `credentialId`: `String` (UUID retornado por `POST /auth/biometric/register`)
  - `userId`: `String` (UUID do usuário dono da credencial)
  - `email`: `String` (exibido na tela de login para identificar a conta vinculada)
  - `displayName`: `String` (exibido no botão/subtítulo de entrada rápida)
  - `privateKeyBase64`: `String` (chave privada PKCS#8/raw ECDSA P-256, nunca transmitida pela rede)
- `fono_biometric_prompt_dismissed_users` (JSON list de `userId`):
  - Lista de usuários que optaram por *"Agora não"* no convite pós-login Google naquele dispositivo.

---

## 4. Transições de Estado (`MobileAuthState` + Convite Biométrico)

```text
AuthUnauthenticated (exibe "Entrar com digital" se houver enrollment válido)
  ├──[Continuar com Google]──▶ Google OIDC → Firebase signInWithCredential → POST /auth/sync
  │     ├── role in (ADMIN, PROFISSIONAL) ──▶ AuthRoleBlocked (limpa sessão + não convida)
  │     ├── status != ACTIVE ──▶ AuthUnauthenticated (mensagem clara)
  │     └── PACIENTE/AUTONOMO válido ──▶ AuthAuthenticated(shouldPromptBiometric: true|false)
  │           ├──[Ativar agora]──▶ local_auth → gera ECDSA P-256 → POST /auth/biometric/register → salva cofre
  │           └──[Agora não]──▶ registra userId em dismissed_users
  │
  └──[Entrar com digital]──▶ local_auth → POST /auth/biometric/challenge → assina ECDSA → POST /auth/biometric/verify
        ├── 200 OK ──▶ Firebase signInWithCustomToken → obtém ID Token fresco → salva cofre → AuthAuthenticated
        └── 401/403 (revogada/inativa) ──▶ limpa enrollment local → AuthUnauthenticated(noticeMessage)
```
