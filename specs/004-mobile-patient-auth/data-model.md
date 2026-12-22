# Data Model: `004-mobile-patient-auth`

**Date**: 2026-12-22 | **Source of Truth**: `apps/api/openapi.json` → `apps/mobile/lib/core/api/generated/`

## 1. Contratos Gerados da API (Read-Only — Não Duplicar)

Os modelos abaixo já são gerados automaticamente em `apps/mobile/lib/core/api/generated/auth/models/`:

| Tipo Gerado (Dart) | Campos Principais | Papel na Feature |
| :--- | :--- | :--- |
| `SyncAuthRequestDto` | `name?: String` | Payload de `POST /auth/sync` |
| `AuthSessionResponseDto` | `user: AuthSessionResponseDtoUser`, `nextStep: AuthSessionResponseDtoNextStep`, `mfaVerifiedForCurrentLogin: bool` | Resposta de `POST /auth/sync`, `GET /auth/me` e `POST /auth/password-changed` |
| `AuthSessionResponseDtoUser` | `id`, `name`, `email`, `emailVerified`, `role`, `status`, `mustChangePassword`, `mfaRequired`, `mfaEnabled`, `lastLoginAt` | Perfil oficial vindo do PostgreSQL |
| `AuthSessionResponseDtoUserRole` | `admin`, `profissional`, `paciente`, `autonomo` | Controle de permissão no mobile (apenas `paciente` e `autonomo`) |
| `AuthSessionResponseDtoUserStatus` | `active`, `inactive`, `pending` (conforme enum OpenAPI) | Bloqueio imediato quando `!= active` |
| `AuthSessionResponseDtoNextStep` | `verifyEmail`, `changePassword`, `mfaSetup`, `mfaVerify`, `ready` | Direcionamento obrigatório de pendências |

## 2. Entidades Locais de Estado da Sessão Mobile

### 2.1 `SecureSessionStorage` (Cofre Criptografado)
Persistido exclusivamente via `flutter_secure_storage`:

| Chave | Tipo Serializado | Restrição |
| :--- | :--- | :--- |
| `fono_firebase_id_token` | `String` (JWT) | Obrigatório enquanto autenticado; nunca logado; apagado em logout, bloqueio de role, erro 401 ou timeout de 30m |
| `fono_last_activity_at_utc` | `String` (ISO-8601 UTC) | Atualizado em interações do usuário e login; usado para validar janela de 30 minutos |

### 2.2 `MobileAuthState` (Máquina de Estados — Sealed Class)

Representa todos os estados possíveis da autenticação no aplicativo:

| Estado | Dados Associados | Rota Permitida |
| :--- | :--- | :--- |
| `AuthChecking` | nenhum | `/splash` |
| `AuthNetworkError` | `message: String`, `canRetry: bool` | `/splash` (com ação **Tentar novamente** e **Sair / Trocar conta**) |
| `AuthUnauthenticated` | `noticeMessage?: String` (ex: sessão expirada por inatividade ou conta inativada) | `/login`, `/forgot-password` |
| `AuthRoleBlocked` | `role: AuthSessionResponseDtoUserRole`, `message: String` | `/role-blocked` (credenciais locais já limpas) |
| `AuthRequiresEmailVerification` | `session: AuthSessionResponseDto` | `/verify-email` |
| `AuthRequiresPasswordChange` | `session: AuthSessionResponseDto` | `/change-password` |
| `AuthRequiresMfaUnsupported` | `session: AuthSessionResponseDto` | `/role-blocked` (ou aviso de MFA pendente na web) |
| `AuthAuthenticated` | `session: AuthSessionResponseDto` (garantido: `role in {paciente, autonomo}`, `status == active`, `nextStep == ready`, `mustChangePassword == false`) | `/shell` (**Jogos**, **Progresso**, **Perfil**) |

## 3. Transições de Estado

```text
[App Boot] -> AuthChecking
  ├── Sem token salvo -> AuthUnauthenticated
  ├── Token expirado por inatividade (>= 30m) -> limpa cofre + signOut -> AuthUnauthenticated(notice)
  ├── Erro de rede no GET /auth/me -> AuthNetworkError (retry ou sair)
  ├── HTTP 401/403 ou status != active -> limpa cofre + signOut -> AuthUnauthenticated(notice)
  ├── role in {admin, profissional} -> limpa cofre + signOut -> AuthRoleBlocked
  ├── nextStep == verifyEmail -> AuthRequiresEmailVerification
  ├── nextStep == changePassword || mustChangePassword == true -> AuthRequiresPasswordChange
  ├── nextStep in {mfaSetup, mfaVerify} -> AuthRequiresMfaUnsupported
  └── nextStep == ready && role in {paciente, autonomo} && status == active -> AuthAuthenticated

[Login Submit]
  ├── Firebase signIn -> obtém ID Token -> salva no SecureSessionStorage -> POST /auth/sync
  └── Aplica exatamente a mesma tabela de avaliação de sessão acima

[Force Change Password Submit]
  ├── Valida política de senha (>=8, <=128, 1 maiúscula, 1 minúscula, != senha temporária, == confirmação)
  ├── Firebase reauthenticate/updatePassword -> força refresh ID Token -> atualiza SecureSessionStorage
  ├── POST /auth/password-changed -> reavalia AuthSessionResponseDto
  └── Se ready -> AuthAuthenticated

[Logout Manual ou Timeout 30m]
  ├── Best-effort POST /auth/logout (se online) -> Firebase signOut -> SecureSessionStorage.clear()
  └── AuthUnauthenticated
```

## 4. Regras de Validação de Formulários

- **E-mail:** obrigatório, `trim().toLowerCase()`, máximo `254` caracteres, formato de e-mail válido.
- **Senha no Login:** obrigatória, mínimo `1` caractere, máximo `128` caracteres.
- **Nova Senha (Troca Obrigatória):**
  - Mínimo `8` caracteres e máximo `128` caracteres.
  - Ao menos 1 letra maiúscula (`[A-Z]`).
  - Ao menos 1 letra minúscula (`[a-z]`).
  - Diferente da senha temporária informada.
  - `confirmNewPassword` idêntica à `newPassword`.
