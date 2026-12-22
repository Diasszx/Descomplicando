# Contracts: API de Autenticação Google & Biometria (`apps/api` ↔ `apps/mobile`)

**Feature**: `007-google-biometric-login` | **Date**: 2026-12-22

> Todos os endpoints abaixo serão expostos no `apps/api/openapi.json` via `@nestjs/swagger` + `createZodDto` e consumidos no `apps/mobile` exclusivamente pelos clients/models gerados em `apps/mobile/lib/core/api/generated/auth/`.

---

## 1. Endpoints REST (`AuthController` — `/auth`)

### 1.1 `POST /auth/sync` *(já existente — reutilizado para Login Google)*
- **Auth**: `Bearer <firebase_id_token>` (`FirebaseAuthGuard`, `@AllowUnlinkedSync`, `@AllowPendingSession`)
- **Rate Limit**: `10 req/min`
- **Comportamento para Google**:
  - Se `firebaseUid` ou `email` existir no PostgreSQL e `status === 'ACTIVE'`: vincula/atualiza `lastLoginAt` e `emailVerified: true` e retorna `AuthSessionResponseDto`.
  - Se o `email` for novo e `body.role === 'AUTONOMO'`: cria usuário `AUTONOMO` com `emailVerified: true` e retorna `AuthSessionResponseDto`.

### 1.2 `POST /auth/biometric/register`
- **OperationId**: `registerBiometricCredential`
- **Auth**: `Bearer <firebase_id_token>` (`FirebaseAuthGuard`, `@Roles('PACIENTE', 'AUTONOMO')` via `RolesGuard`)
- **Rate Limit**: `10 req/min`
- **Request (`RegisterBiometricCredentialRequestDto`)**:
  ```json
  {
    "publicKeySpki": "<base64-spki-ecdsa-p256>",
    "deviceLabel": "Pixel 8",
    "platform": "ANDROID"
  }
  ```
- **Response `201 Created` (`BiometricCredentialResponseDto`)**:
  ```json
  {
    "credentialId": "550e8400-e29b-41d4-a716-446655440000",
    "deviceLabel": "Pixel 8",
    "platform": "ANDROID",
    "status": "ACTIVE",
    "createdAt": "2026-12-22T18:00:00.000Z",
    "lastUsedAt": null
  }
  ```
- **Erros**: `400` (chave pública SPKI inválida ou não ECDSA P-256), `401` (token inválido), `403` (`ADMIN`/`PROFISSIONAL` bloqueados para biometria mobile ou conta inativa).

### 1.3 `POST /auth/biometric/challenge` *(público, com rate limit estrito)*
- **OperationId**: `createBiometricChallenge`
- **Auth**: Nenhuma (usado antes da sessão existir, na tela de login)
- **Rate Limit**: `10 req/min`
- **Request (`CreateBiometricChallengeRequestDto`)**:
  ```json
  {
    "credentialId": "550e8400-e29b-41d4-a716-446655440000"
  }
  ```
- **Response `200 OK` (`CreateBiometricChallengeResponseDto`)**:
  ```json
  {
    "challengeId": "770e8400-e29b-41d4-a716-446655440111",
    "challenge": "<base64url-32-random-bytes>",
    "expiresAt": "2026-12-22T18:02:00.000Z"
  }
  ```
- **Erros**: `401` (`BIOMETRIC_CREDENTIAL_INVALID` — credencial inexistente, revogada ou conta inativa, sem enumerar detalhes internos).

### 1.4 `POST /auth/biometric/verify` *(público, com rate limit estrito)*
- **OperationId**: `verifyBiometricChallenge`
- **Auth**: Nenhuma (validado criptograficamente por assinatura ECDSA P-256)
- **Rate Limit**: `10 req/min`
- **Request (`VerifyBiometricChallengeRequestDto`)**:
  ```json
  {
    "credentialId": "550e8400-e29b-41d4-a716-446655440000",
    "challengeId": "770e8400-e29b-41d4-a716-446655440111",
    "signature": "<base64-ecdsa-sha256-signature>"
  }
  ```
- **Response `200 OK` (`VerifyBiometricChallengeResponseDto`)**:
  ```json
  {
    "customToken": "<firebase-custom-token>",
    "session": { "...AuthSessionResponseDto..." }
  }
  ```
- **Validações obrigatórias no servidor**:
  1. `challengeId` pertence a `credentialId`, `usedAt === null` e `expiresAt > now`.
  2. Marca `usedAt = now` atomicamente antes de emitir o token (impede replay).
  3. Credencial tem `status === 'ACTIVE'` e `revokedAt === null`.
  4. Usuário tem `status === 'ACTIVE'`, `deletedAt === null`, `firebaseUid !== null`, `role` em `['PACIENTE', 'AUTONOMO']` e `mfaEnabled === false` (ou respeita `nextStep`).
  5. Assinatura verificada com `crypto.verify('sha256', Buffer.from(challenge, 'utf8'), { key: publicKeyObject, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64'))`.
  6. Atualiza `lastUsedAt` da credencial e `lastLoginAt` do usuário.
  7. Emite `customToken` via `firebaseAdminService.createCustomToken(user.firebaseUid)`.
- **Erros**: `401` (`BIOMETRIC_VERIFICATION_FAILED` / `BIOMETRIC_CHALLENGE_EXPIRED`), `403` (`ACCOUNT_INACTIVE` ou perfil não permitido).

### 1.5 `DELETE /auth/biometric/credentials/:credentialId`
- **OperationId**: `revokeBiometricCredential`
- **Auth**: `Bearer <firebase_id_token>` (`FirebaseAuthGuard`)
- **Rate Limit**: `10 req/min`
- **Comportamento**: Filtra obrigatoriamente por `id: credentialId` **e** `userId: currentUser.id` (prevenção de IDOR — Princípio III). Marca `status = 'REVOKED'` e `revokedAt = now` (soft revoke). Retorna `204 No Content` (ou `{ revoked: true }`).

---

## 2. Contratos de Abstração Mobile (`apps/mobile`)

- `FirebaseAuthGateway` ganha dois novos métodos testáveis:
  - `Future<GoogleSignInResult?> signInWithGoogle()` (retorna `null` quando usuário cancela a seleção sem erro).
  - `Future<String> signInWithCustomToken({required String customToken})` (troca o `customToken` do servidor por um `idToken` fresco).
- `BiometricAuthGateway` (abstração sobre `local_auth` + geração/assinatura ECDSA P-256 via `cryptography`):
  - `Future<bool> isBiometricAvailable()`
  - `Future<bool> authenticate({required String localizedReason})`
  - `Future<BiometricKeyPair> generateKeyPair()` (retorna `publicKeySpkiBase64` + `privateKeyBase64`)
  - `Future<String> signChallenge({required String challenge, required String privateKeyBase64})` (assinatura ECDSA P-256 IEEE P1363 em Base64)
- `BiometricEnrollmentStorage` (sobre `flutter_secure_storage`, zero `SharedPreferences`):
  - `readEnrollment()`, `saveEnrollment(...)`, `clearEnrollment()`, `isPromptDismissed(userId)`, `markPromptDismissed(userId)`.
