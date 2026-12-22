# Interface Contracts: `004-mobile-patient-auth`

**Source of Truth**: `apps/api/openapi.json` → `apps/mobile/lib/core/api/generated/auth/auth_client.dart`

## 1. Contratos HTTP da API (via `AuthClient` gerado)

Todos os endpoints autenticados enviam `Authorization: Bearer <firebase_id_token>` automaticamente pelo interceptor em `apps/mobile/lib/core/api/dio_client.dart`.

| Operação | Método & Rota | Método Dart (`AuthClient`) | Request DTO | Response DTO | Quando é Chamado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Sincronizar sessão | `POST /auth/sync` | `authClient.syncAuth(body: SyncAuthRequestDto())` | `SyncAuthRequestDto` | `AuthSessionResponseDto` | Imediatamente após login bem-sucedido no Firebase |
| Revalidar sessão | `GET /auth/me` | `authClient.getAuthMe()` | — | `AuthSessionResponseDto` | Na reabertura do app (`bootstrap`) e após recarregar verificação de e-mail |
| Confirmar troca de senha | `POST /auth/password-changed` | `authClient.confirmPasswordChanged()` | — | `AuthSessionResponseDto` | Após `updatePassword` no Firebase no fluxo `mustChangePassword` |
| Encerrar sessão | `POST /auth/logout` | `authClient.authControllerLogout()` | — | `void` | Best-effort no logout manual antes de limpar credenciais locais |

### Regra de Atualização de Contrato
Se qualquer campo destes endpoints mudar no `apps/api`:
1. Executar `pnpm openapi:generate` na raiz do monorepo.
2. Executar `dart run swagger_parser` e `dart run build_runner build` em `apps/mobile`.
3. Nunca editar manualmente arquivos em `apps/mobile/lib/core/api/generated/`.

---

## 2. Contrato de Identidade (`FirebaseAuthGateway`)

Interface Dart em `apps/mobile/lib/features/auth/data/firebase_auth_gateway.dart`:

- `Future<String> signInWithEmailAndPassword({required String email, required String password})` → autentica e retorna ID Token atualizado.
- `Future<String?> getCurrentIdToken({bool forceRefresh = false})` → retorna ID Token atual do usuário Firebase (se houver).
- `Future<void> updatePassword({required String currentPassword, required String newPassword})` → reautentica com a senha temporária e atualiza a senha no Firebase.
- `Future<void> sendPasswordResetEmail({required String email})` → dispara e-mail de redefinição.
- `Future<void> sendEmailVerification()` → reenvia confirmação de e-mail para o usuário atual.
- `Future<void> reloadCurrentUser()` → atualiza status de `emailVerified` no SDK Firebase.
- `Future<void> signOut()` → encerra sessão no SDK Firebase.

---

## 3. Contrato de Mapeamento de Erros (pt-BR Neutro e Acessível)

| Origem / Código | Comportamento | Mensagem ao Usuário (pt-BR) |
| :--- | :--- | :--- |
| Firebase `invalid-credential`, `user-not-found`, `wrong-password` | Impede login sem revelar qual campo falhou | *"E-mail ou senha incorretos. Confira seus dados e tente novamente."* |
| Firebase `too-many-requests` ou HTTP `429` | Informa limite temporário | *"Muitas tentativas seguidas. Aguarde alguns instantes antes de tentar novamente."* |
| Firebase `user-disabled` ou HTTP `403` (`ACCOUNT_INACTIVE`) | Limpa cofre + signOut | *"Sua conta está inativa no momento. Fale com seu fonoaudiólogo ou suporte."* |
| HTTP `401` (`INVALID_TOKEN` / token revogado) | Limpa cofre + signOut | *"Sua sessão expirou. Faça login novamente para continuar."* |
| Erro de rede (`DioExceptionType.connectionError`, `connectionTimeout`, `network-request-failed`) | Mantém opção de retry (não trava em loading) | *"Sem conexão no momento. Verifique sua internet e tente novamente."* |
| `role in {ADMIN, PROFISSIONAL}` | Limpa cofre + signOut + `RoleBlockedPage` | *"O aplicativo mobile é exclusivo para pacientes e usuários autônomos. Para acesso profissional ou administrativo, utilize o portal web."* |
| Recuperação de senha (`sendPasswordResetEmail`) | Mesmo em `user-not-found`, retorna confirmação neutra | *"Se o e-mail informado estiver cadastrado, enviaremos as instruções para redefinir sua senha."* |
