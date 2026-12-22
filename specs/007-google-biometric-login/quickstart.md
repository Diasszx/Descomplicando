# Quickstart Validation Guide: Login com Google e Acesso Rápido por Biometria

**Feature**: `007-google-biometric-login` | **Date**: 2026-12-22

---

## Pré-requisitos

1. **Firebase Console**:
   - Provedor **Google** habilitado em *Authentication → Sign-in method*.
   - Impressão digital **SHA-1** (debug e release) cadastrada no app Android do projeto Firebase e `apps/mobile/android/app/google-services.json` atualizado (contendo o `oauth_client` tipo 3 — Web Client ID).
2. **PostgreSQL / Prisma**:
   - Migration da tabela `user_biometric_credentials` e `user_biometric_challenges` aplicada (`pnpm --filter @fono/api db:migrate:deploy`).
3. **Sincronia OpenAPI → Dart**:
   ```powershell
   pnpm openapi:generate
   Set-Location apps/mobile
   dart run swagger_parser
   dart run build_runner build --delete-conflicting-outputs
   ```

---

## 1. Testes Automatizados (CI Local)

```powershell
# Shared + API (unitários + integração Supertest incluindo 401/403 e anti-replay)
pnpm --filter @fono/shared test
pnpm --filter @fono/api test

# Mobile (análise estática + testes unitários/widget com fakes de Google e Biometria)
Set-Location apps/mobile
flutter analyze
flutter test
```

---

## 2. Validação Ponta a Ponta em Dispositivo/Emulador com Digital

### Cenário A — Primeiro Login com Google + Convite Biométrico (US1 & US2)
1. Abra o app deslogado e toque em **Continuar com Google**.
2. Selecione uma conta Google (nova ou de paciente cadastrado).
   - **Esperado**: Login conclui, sincroniza com `POST /auth/sync` e exibe o diálogo/sheet *"Ativar acesso rápido com digital?"* com opções **Ativar agora** e **Agora não**.
3. Toque em **Ativar agora** e confirme a digital no sensor do aparelho.
   - **Esperado**: Credencial registrada no servidor (`POST /auth/biometric/register`), confirmação exibida e entrada no `/shell`.

### Cenário B — Reentrada com Digital após Logout ou Timeout (US3)
1. Vá na aba **Perfil** e toque em **Sair**.
2. Na tela de login, confirme que o botão **Entrar com digital** aparece exibindo o nome/e-mail da conta vinculada.
3. Toque em **Entrar com digital** e confirme a digital.
   - **Esperado**: Em menos de 5 segundos o app valida o desafio no servidor (`challenge` → `verify`), autentica com `customToken` e abre o `/shell`.

### Cenário C — Gerenciamento no Perfil e Revogação (US4)
1. Na aba **Perfil**, desative o switch **Acesso rápido com digital**.
2. Faça logout e verifique a tela de login.
   - **Esperado**: O botão **Entrar com digital** não aparece mais; tentativas antigas de `verify` com a credencial revogada retornam `401`.
