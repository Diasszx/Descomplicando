# Contrato: Endpoints OAuth 2.1 (Authorization Server) e Metadados

Base: `PUBLIC_API_URL` (ex.: `https://fono-api-liaw.onrender.com`). Recurso MCP: `${PUBLIC_API_URL}/mcp`.
Schemas Zod: `packages/shared/src/oauth/`. Rotas marcadas com 🌐 usam CORS público sem credenciais (R10).

## Discovery

### 🌐 `GET /.well-known/oauth-protected-resource` (e `/.well-known/oauth-protected-resource/mcp`)
RFC 9728.
```json
{
  "resource": "https://<api>/mcp",
  "authorization_servers": ["https://<api>"],
  "scopes_supported": ["fono:read", "fono:write"],
  "bearer_methods_supported": ["header"],
  "resource_name": "FonoGames",
  "resource_documentation": "https://<web>/ajuda/conectar-ia"
}
```

### 🌐 `GET /.well-known/oauth-authorization-server`
RFC 8414.
```json
{
  "issuer": "https://<api>",
  "authorization_endpoint": "https://<api>/oauth/authorize",
  "token_endpoint": "https://<api>/oauth/token",
  "registration_endpoint": "https://<api>/oauth/register",
  "revocation_endpoint": "https://<api>/oauth/revoke",
  "response_types_supported": ["code"],
  "grant_types_supported": ["authorization_code", "refresh_token"],
  "code_challenge_methods_supported": ["S256"],
  "token_endpoint_auth_methods_supported": ["none"],
  "scopes_supported": ["fono:read", "fono:write"],
  "client_id_metadata_document_supported": true
}
```

## 🌐 `POST /oauth/register`
Dynamic Client Registration (RFC 7591). Clientes públicos (`token_endpoint_auth_method: none`).

**Request** (JSON):
```json
{ "client_name": "Muse", "redirect_uris": ["https://muse.example/oauth/callback"],
  "client_uri": "https://muse.example", "logo_uri": "https://muse.example/logo.png" }
```
**201**:
```json
{ "client_id": "fgc_…", "client_id_issued_at": 1798170000, "client_name": "Muse",
  "redirect_uris": ["…"], "grant_types": ["authorization_code","refresh_token"],
  "response_types": ["code"], "token_endpoint_auth_method": "none" }
```
**400** `invalid_redirect_uri` / `invalid_client_metadata`. **429** se passar de 10 registros/h por IP.

**CIMD**: se o `client_id` recebido em `/authorize` for uma URL HTTPS, o AS busca o documento (timeout de 3 s, até 5 KB, cache de 24 h). O campo `client_id` do documento precisa ser igual à URL.

## `GET /oauth/authorize`
Parâmetros: `response_type=code`, `client_id`, `redirect_uri`, `code_challenge`, `code_challenge_method=S256`, `scope`, `state`, `resource`.

- **Sucesso**: cria um `OAuthAuthorizationRequest` (validade de 10 min) e responde **302** → `${WEB_APP_URL}/conectar-ia?request=<id>`.
- **Erro com client/redirect inválido**: página de erro, **sem** redirecionar (proteção contra open redirect).
- **Outros erros**: 302 para `redirect_uri?error=invalid_request|invalid_scope|invalid_target&state=…`.
- **Cliente bloqueado**: `error=unauthorized_client`.

## Consentimento (consumido pelo `apps/web`; `FirebaseAuthGuard` + `SessionReadyGuard`)

### `GET /oauth/consent-requests/:requestId`
**200**:
```json
{ "requestId": "uuid", "client": { "name": "Muse", "redirectHost": "muse.example", "logoUri": null },
  "requestedScopes": ["fono:read","fono:write"],
  "user": { "name": "Dra. Ana", "role": "PROFISSIONAL" },
  "termsRequired": true, "termsVersion": "2026-12-v1",
  "existingConnection": { "id": "uuid", "scopes": ["fono:read"] } }
```
- **403** `AI_CONNECTION_ROLE_NOT_ALLOWED` (ADMIN) ou `ACCOUNT_INACTIVE`.
- **410** `CONSENT_REQUEST_EXPIRED` (expirado ou já decidido).
- **401/403** dos guards existentes quando MFA ou troca de senha estão pendentes (o web conduz o fluxo `nextStep`).

### `POST /oauth/consent-requests/:requestId/decision`
**Request**:
```json
{ "approve": true, "grantWrite": false, "acceptTermsVersion": "2026-12-v1" }
```
**200**:
```json
{ "redirectUrl": "https://muse.example/oauth/callback?code=…&state=…" }
```
- **Recusa**: `redirectUrl` com `error=access_denied`.
- **422** `TERMS_ACCEPTANCE_REQUIRED` quando o termo é obrigatório e não foi enviado.
- **Escopos**: `grantWrite` só é aceito se `fono:write` foi solicitado.
- **Efeitos**: cria `AiConnection` (encerrando a anterior do mesmo par usuário+IA), `AiConsentAcceptance` quando aplicável e o código (validade de 60 s).

## 🌐 `POST /oauth/token`
`application/x-www-form-urlencoded`.

**authorization_code**: `grant_type`, `code`, `redirect_uri`, `client_id`, `code_verifier`, `resource`.
**refresh_token**: `grant_type`, `refresh_token`, `client_id`, `resource?`.

**200**:
```json
{ "access_token": "fgat_…", "token_type": "Bearer", "expires_in": 3600,
  "refresh_token": "fgrt_…", "scope": "fono:read fono:write" }
```
Respostas de erro (RFC 6749):
- `invalid_grant`: code expirado/usado, PKCE inválido, refresh rotacionado (o que **revoga a conexão**) ou conexão `REVOKED`/`EXPIRED`.
- `invalid_client`.
- `invalid_target`: resource diferente de `/mcp`.

Um refresh bem-sucedido renova `lastUsedAt`/`expiresAt` da conexão. Cabeçalho `Cache-Control: no-store`.

## 🌐 `POST /oauth/revoke`
RFC 7009, form-encoded `token`, `token_type_hint?`, `client_id`. Revoga a conexão inteira (`USER_REVOKED`). Sempre responde **200**.

## Resposta 401 do recurso MCP
```
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer resource_metadata="https://<api>/.well-known/oauth-protected-resource", error="invalid_token"
```
Escopo insuficiente **não** gera 403 HTTP; vira erro de tool (ver [mcp-tools.md](./mcp-tools.md)).
