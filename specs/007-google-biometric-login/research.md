# Research: Login com Google e Acesso Rápido por Biometria no Aplicativo Mobile

**Feature**: `007-google-biometric-login` | **Date**: 2026-12-22

---

## 1. Protocolo de Login com Google (OpenID Connect → Firebase Auth)

- **Decision**: Adotar `google_sign_in` (`^6.2.2`) no `apps/mobile` para executar o fluxo OpenID Connect nativo do Google (Android/iOS), obter `idToken` e `accessToken`, convertê-los em `GoogleAuthProvider.credential(accessToken: ..., idToken: ...)` e autenticar via `FirebaseAuth.instance.signInWithCredential(...)`, seguido de `POST /auth/sync` no `apps/api`.
- **Rationale**: A Constituição v2.4.0 estabelece o Firebase Authentication como provedor único de identidade e o PostgreSQL (`POST /auth/sync`) como única fonte de verdade para `role`, `status` e vínculos clínicos. O fluxo `google_sign_in` → `signInWithCredential` → `POST /auth/sync` reutiliza integralmente `FirebaseAuthGuard`, `checkRevoked: true`, validação de conta ativa e criação/vinculação por e-mail já existentes em `AuthService.syncUser`.
- **Alternatives considered**:
  - Validar o Google ID Token diretamente no NestJS sem passar pelo Firebase Auth: rejeitado porque quebraria a unicidade do `firebaseUid` e exigiria manter dois emissores de sessão paralelos nos guards do backend.

---

## 2. Protocolo de Acesso Rápido por Biometria após 1º Login com Google

- **Decision**: Implementar protocolo **Challenge-Response Assimétrico (ECDSA P-256 / SHA-256, estilo FIDO2 Proof-of-Possession)** combinado com `local_auth` (`^2.3.0`) + `cryptography` (`^2.7.0`) no Flutter e emissão de **Firebase Custom Token** (`firebase-admin` `createCustomToken`) no NestJS (`apps/api`) após verificação criptográfica da assinatura e do status da conta no PostgreSQL.
- **Rationale**:
  - Armazenar apenas um Firebase ID Token no `flutter_secure_storage` falha após **1 hora** (expiração do JWT) ou após logout manual (quando o Firebase encerra a sessão local).
  - Com par de chaves **ECDSA P-256** gerado no aparelho: a **chave privada** nunca sai do `flutter_secure_storage` (protegido por Android Keystore / iOS Keychain) e só é utilizada após aprovação da digital via `local_auth`. O servidor armazena apenas a **chave pública (SPKI Base64)** em PostgreSQL (`user_biometric_credentials`), emite um desafio efêmero de uso único (`user_biometric_challenges`, TTL 2 minutos, proteção anti-replay), valida a assinatura via `node:crypto` nativo (zero dependências externas de criptografia no backend), confirma `user.status === 'ACTIVE'` e `role in ['PACIENTE', 'AUTONOMO']`, e retorna um **Firebase Custom Token** fresco para o app chamar `signInWithCustomToken(...)`.
  - Funciona de forma confiável em Staging (Render), Produção e desenvolvimento local, sem exigir infraestrutura externa de Apple App Site Association (AASA) / Digital Asset Links de Passkeys FIDO2 nativas.
- **Alternatives considered**:
  - **Passkeys / WebAuthn nativo (`passkeys` plugin)**: exige configuração de domínio associado (`assetlinks.json` / `apple-app-site-association`) com SHA-256 de keystore de produção e domínio fixo HTTPS; inviável para validação rápida em Staging (`onrender.com`) e emuladores locais.
  - **Reutilização de Refresh Token / ID Token sem validação no servidor**: inseguro (não permite revogação por dispositivo no banco e falha quando o usuário faz logout).

---

## 3. Vinculação de Contas Existentes vs. Contas Novas via Google

- **Decision**:
  - Quando o usuário entra com Google e o e-mail ainda **não existe** no PostgreSQL, `POST /auth/sync` recebe `role: 'AUTONOMO'` (derivando nome do token Google) e cria a conta `AUTONOMO` com `emailVerified: true` (fornecido pelo Google).
  - Quando o e-mail já **existe** no PostgreSQL (por exemplo, um `PACIENTE` criado pelo fonoaudiólogo com um endereço `@gmail.com`) e já possui `firebaseUid` diferente ou igual:
    - No Firebase Auth (configuração padrão *One account per email address*), entrar com Google usando o mesmo e-mail de uma conta e-mail/senha existente mantém o **mesmo `uid`** no Firebase, fazendo com que `AuthService.syncUser` encontre diretamente `existingByUid`!
    - Caso `existingByEmail` exista com `firebaseUid: null`, `AuthService.syncUser` já vincula o `firebaseUid`.
  - Se o usuário sincronizado tiver `role` `ADMIN` ou `PROFISSIONAL`, o app mobile bloqueia imediatamente em `AuthRoleBlocked`, limpa o cofre local e não exibe convite biométrico.
- **Rationale**: Preserva 100% da separação entre Modelo Clínico (`PACIENTE`) e Modelo Autônomo (`AUTONOMO`) da Constituição v2.4.0 sem criar contas duplicadas.
- **Alternatives considered**: Bloquear e-mails novos no login com Google. Rejeitado porque impede que novos usuários autônomos se cadastrem com 1 toque via Google.

---

## 4. Convite Pós-Login e Troca de Usuário no Mesmo Dispositivo

- **Decision**:
  - Persistir no `flutter_secure_storage` (nunca em `SharedPreferences`) um registro JSON pequeno (`biometric_enrollment`) contendo `{ credentialId, userId, email, displayName, privateKeyBase64 }` e um conjunto de `dismissedUserIds` para lembrar usuários que tocaram em *"Agora não"* no convite pós-login.
  - O convite pós-login só aparece quando: (1) o login acabou de ser concluído via **Google**, (2) o dispositivo suporta biometria configurada (`canCheckBiometrics && isDeviceSupported && availableBiometrics.isNotEmpty`), (3) não há credencial biométrica ativa para este `userId`, e (4) este `userId` não recusou o convite anteriormente.
  - Ao fazer login com um `userId` diferente do registrado em `biometric_enrollment`, o app limpa imediatamente a credencial biométrica da conta anterior (FR-009), impedindo acesso cruzado em celulares compartilhados.
- **Rationale**: Garante excelente UX (sem popups repetitivos) e isolamento estrito entre contas em dispositivos compartilhados por pais e filhos.
- **Alternatives considered**: Permitir múltiplas credenciais biométricas simultâneas no mesmo aparelho. Rejeitado por elevar risco de confusão e acesso cruzado de prontuário infantil em celulares compartilhados.

---

## 5. Contratos Compartilhados (`packages/shared` → `openapi.json` → Dart)

- **Decision**: Definir todos os schemas Zod dos novos endpoints biométricos em `packages/shared/src/auth/biometric-auth.schema.ts`, expor DTOs via `createZodDto` em `apps/api/src/openapi/dto/api.dto.ts`, decorar no `AuthController` com `@ApiBody` / `@ApiOkResponse` e regenerar o client Dart via `pnpm openapi:generate` → `dart run swagger_parser` → `dart run build_runner build`.
- **Rationale**: Cumprimento estrito da Regra de Ouro #1 da Constituição v2.4.0 (Single Source of Truth, zero DTOs manuais em Dart).
- **Alternatives considered**: Chamar os endpoints biométricos via `Dio` cru com `Map<String, dynamic>`. Rejeitado por violação direta da Constituição e dos guardrails do `/fono-flutter-specialist`.
