# Research: Conector MCP para Assistentes de IA

**Feature**: `009-mcp-ai-connector` | **Date**: 2026-12-25 | **Plan**: [plan.md](./plan.md)

Cada item resolve uma incógnita do Technical Context no formato **Decision / Rationale / Alternatives considered**.

---

## R1. Onde hospedar o servidor MCP

- **Decision**: Novo módulo `McpModule` dentro de `apps/api` (NestJS), expondo um único endpoint **Streamable HTTP** em `POST /mcp`, em modo **stateless** (sem `Mcp-Session-Id`). Usa o SDK oficial `@modelcontextprotocol/sdk` (`McpServer` + `StreamableHTTPServerTransport`). Cada requisição monta um `McpServer` com as tools filtradas pelo perfil e pelos escopos da conexão autenticada.
- **Rationale**: reaproveita Prisma, os services de domínio já testados (patients, games, notifications) e as regras de isolamento por `profissionalId`. A constituição proíbe importar código entre apps, então um `apps/mcp` separado teria de duplicar regras ou chamar a API via HTTP. O modo stateless funciona bem no Render (instância única, que pode reiniciar) e dispensa um store de sessões.
- **Alternatives considered**:
  - `apps/mcp` separado chamando a API REST: dobra latência e deploy e exige token-exchange interno.
  - `@rekog/mcp-nest`: mais uma camada de terceiros sobre o SDK oficial, com menos controle sobre auth.
  - Transporte SSE legado: depreciado pelo protocolo.

## R2. Servidor de autorização OAuth (link de conexão + login)

- **Decision**: Implementar um **Authorization Server OAuth 2.1 mínimo dentro do `apps/api`** (`OAuthModule`), seguindo a especificação de autorização do MCP:
  - `/.well-known/oauth-protected-resource` (RFC 9728) e `/.well-known/oauth-authorization-server` (RFC 8414);
  - `POST /oauth/register` (Dynamic Client Registration, RFC 7591);
  - **Client ID Metadata Documents** (`client_id` = URL HTTPS);
  - `GET /oauth/authorize` com **PKCE S256 obrigatório** e **Resource Indicators** (RFC 8707);
  - `POST /oauth/token` (`authorization_code` e `refresh_token`);
  - `POST /oauth/revoke` (RFC 7009).

  O login e o consentimento acontecem no `apps/web` (rota `/conectar-ia`), reutilizando o login Firebase atual e o gate de MFA/`nextStep` do `SessionReadyGuard`.
- **Rationale**: o Firebase Auth é só um provedor de identidade e **não** atua como Authorization Server OAuth para clientes de terceiros. A constituição define o PostgreSQL como fonte da verdade de permissões, e conexões, escopos, expiração por inatividade e auditoria são regras de negócio próprias (FR-008/008a/008b, FR-021).
- **Alternatives considered**:
  - Auth0, WorkOS, Stytch Connected Apps: um segundo IdP pago e sincronização de identidade com o Firebase. Conflita com "Firebase = identidade única".
  - Better Auth com MCP plugin / Neon Auth OAuth Server: exigiria migrar a identidade do Firebase.
  - Usar o ID Token Firebase do usuário como bearer: vaza credencial de primeira parte para terceiros, sem escopo nem revogação por IA.

## R3. Formato dos tokens

- **Decision**: **tokens opacos** (32 bytes aleatórios, base64url, prefixos `fgat_` para access e `fgrt_` para refresh). Só o **hash SHA-256** é persistido. Vida útil:
  - access token: **1 h**;
  - refresh token: **rotacionado a cada uso**, com validade limitada a `connection.expiresAt`.

  Reutilizar um refresh token já rotacionado **revoga a conexão inteira** (detecção de roubo).
- **Rationale**: a revogação precisa valer em até 1 minuto (SC-003) e a expiração por inatividade é dinâmica, então toda chamada já consulta o banco. Um JWT não traria ganho e dificultaria a revogação imediata. Tokens de alta entropia dispensam salt/bcrypt; SHA-256 basta para lookup indexado.
- **Alternatives considered**: JWT RS256 com introspecção. Rejeitado pela complexidade de gerenciar chaves sem benefício, já que a consulta ao banco é obrigatória.

## R4. Expiração por inatividade (D8)

- **Decision**: `AiConnection.lastUsedAt` e `expiresAt = lastUsedAt + janela(role)`, com janela de 30 d para `PROFISSIONAL` e 90 d para `PACIENTE`/`AUTONOMO`.
  - **Renovação**: cada chamada MCP ou refresh bem-sucedido renova os campos. Para reduzir escrita, só persiste se `now - lastUsedAt > 1 h`.
  - **Job diário** (`@nestjs/schedule`, já usado em notifications):
    - marca `EXPIRED` quem passou de `expiresAt`;
    - envia aviso a quem está em `expiresAt - 7d` e ainda não foi avisado (`expiryWarningSentAt`). O aviso sai por e-mail (R6) e por push FCM quando houver dispositivo ativo.
  - **Configuração**: os valores ficam em env (`AI_CONNECTION_IDLE_DAYS_PROFESSIONAL`, `AI_CONNECTION_IDLE_DAYS_DEFAULT`, `AI_CONNECTION_EXPIRY_WARNING_DAYS`).
- **Rationale**: atende SC-008/SC-009 e a premissa de prazos configuráveis.
- **Alternatives considered**: TTL fixo no refresh token. Rejeitado porque não contempla a regra "quem usa nunca expira".

## R5. Revogação automática (FR-021)

- **Decision**: `AiConnectionsService.revokeAllForUser(userId, reason)` é chamado em `POST /auth/password-changed`, `POST /auth/logout` (logout global), na desativação de conta (`status=INACTIVE`/`deletedAt`) e em qualquer mudança de `role`. O guard do MCP também revalida `user.status`, `deletedAt` e `role` a cada chamada (defesa em profundidade).
- **Rationale**: cobre eventos com e sem hook explícito.

## R6. Envio de e-mail transacional (convite + aviso de expiração)

- **Decision**: **Resend** via API HTTP, encapsulado em `EmailModule` com interface `EmailSender`. Há um adapter `ResendEmailSender` e um `ConsoleEmailSender`, usado em dev/test (log sem o token do link). Templates HTML/texto em PT-BR versionados em `apps/api/src/email/templates/`. Env: `EMAIL_PROVIDER` (`resend` | `console`), `RESEND_API_KEY`, `EMAIL_FROM`.
- **Rationale**: SDK simples, plano gratuito suficiente para o volume clínico inicial, domínio próprio com SPF/DKIM e boa entregabilidade. A interface permite trocar de provedor sem impacto.
- **Alternatives considered**:
  - SendGrid: setup e templates mais pesados.
  - Amazon SES: exige conta AWS e saída do sandbox.
  - Templates de e-mail do Firebase: genéricos ("redefinir senha"), únicos por projeto e sem dados do profissional. Rejeitado na spec (D11).

## R7. Link de convite (72 h, uso único)

- **Decision**: **token próprio de convite** (32 bytes aleatórios, só o hash persistido em `PatientActivationInvite`), com expiração de 72 h. O link aponta para `apps/web` → `/ativar-conta?token=...`. A página chama `GET /patient-invites/validate` e depois `POST /patient-invites/accept` com a nova senha. No aceite, a API **cria o usuário no Firebase** (`createUser` com email e senha, `emailVerified: true`), grava `firebaseUid` e marca o paciente como `ACTIVE`.
  - Para pacientes no fluxo de convite, o usuário Firebase **só é criado no aceite**. Se o e-mail estiver errado, nunca existirá uma conta Firebase "fantasma" com dados do paciente.
  - O fluxo alternativo de senha temporária continua criando o usuário Firebase imediatamente, como hoje.
- **Rationale**: o `generatePasswordResetLink` do Firebase expira em cerca de 1 h e não é configurável, o que viola FR-073 (72 h). O token próprio permite uso único, invalidação no reenvio (FR-074) e status rastreável (FR-075).
- **Alternatives considered**: criar o usuário Firebase sem senha e enviar o link de reset do Firebase. Rejeitado pela validade curta e pela UX de "redefinir senha".

## R8. Escopos OAuth

- **Decision**: dois escopos: `fono:read` (obrigatório, sempre concedido) e `fono:write` (opt-in na tela de consentimento). `tools/list` retorna todas as tools do **perfil**. Tools de escrita chamadas sem `fono:write` retornam erro de tool (`isError: true`) com código `WRITE_SCOPE_REQUIRED` e mensagem orientando a reconexão (FR-025).
- **Rationale**: listar as tools de escrita permite à IA explicar ao usuário como habilitá-las, em vez de "não saber" que existem.

## R9. Clientes de IA: registro e anti-spoofing

- **Decision**:
  - **DCR aberto**, com rate limit de 10 registros/h por IP.
  - **Redirect URIs**: só `https://` ou loopback `http://127.0.0.1|localhost:*`, comparados por igualdade exata.
  - **CIMD**: suportado quando `client_id` é uma URL HTTPS. O documento é buscado com timeout de 3 s, limite de 5 KB e cache de 24 h.
  - **Consentimento**: a tela mostra `client_name` **e** o host do `redirect_uri`.
  - **Bloqueio**: `AiClient.status = BLOCKED` pode ser alterado manualmente no banco (sem UI ADMIN na v1).
- **Rationale**: segue o padrão MCP (D6) e cobre o edge case de nome enganoso.

## R10. CORS e cabeçalhos nas rotas públicas

- **Decision**:
  - **CORS aberto e sem credenciais**: middleware específico (`Access-Control-Allow-Origin: *`, sem `credentials`) apenas para `/.well-known/oauth-*`, `/oauth/register`, `/oauth/token`, `/oauth/revoke` e `/mcp`.
  - **CORS global inalterado**: as demais rotas mantêm a política atual.
  - **Cabeçalhos expostos**: `WWW-Authenticate` e `Mcp-Protocol-Version`.
- **Rationale**: clientes MCP rodando no navegador precisam desse acesso. O bearer token não é cookie, então CORS `*` sem credenciais não expõe sessão. O schema de env continua proibindo `*` em `CORS_ORIGINS` (regra global preservada). Desvio registrado em Complexity Tracking.

## R11. Rate limiting por conexão

- **Decision**: `AiConnectionThrottlerGuard` (extensão do `FonoThrottlerGuard`) com tracker = `aiConnectionId`. Limites:

  | Escopo | Limite |
  |---|---|
  | Global por conexão | 100 req/min |
  | Tools de escrita | 20/min |
  | `cadastrar_paciente` (FR-057) | 10/h, contagem persistida via auditoria |
  | Endpoints OAuth | 10/min por IP |

## R12. Auditoria (FR-022/023)

- **Decision**: tabela `ai_audit_logs` gravada por um interceptor da camada MCP. Campos: conexão, usuário, tool, tipo, `patientId` afetado, resultado (`SUCCESS`/`DENIED`/`ERROR`), código de erro, latência e data.
  - **Sem dados clínicos**: não grava argumentos completos nem respostas; só os identificadores.
  - **Retenção**: visível ao usuário por 90 dias; purga interna após 365 dias via job.
  - **Axiom**: recebe só métricas sem `patientId`.
- **Rationale**: atende LGPD e a constituição VII (logs sem dados sensíveis).

## R13. Minimização de dados (FR-026)

- **Decision**: as respostas das tools usam **schemas Zod de saída dedicados** em `packages/shared/src/mcp`, nunca as entidades Prisma nem os DTOs do painel. A idade é calculada a partir de `birthDate`, e o e-mail do paciente não é retornado. Testes de contrato verificam que nenhuma chave proibida (`email`, `cpf`, `phone`, `password`, `token`, `firebaseUid`) aparece em nenhuma resposta (SC-005).
- **Rationale**: o modelo `Patient` não tem CPF nem contatos do responsável. O dado sensível existente é o `email` do usuário, que passa a ser filtrado.

## R14. Soft delete de jogos no plano (FR-028, FR-054)

- **Decision**: adicionar `removedAt DateTime?` e `releasedLevelNumber Int?` (nível inicial, FR-053) em `TherapeuticPlanGame`. Para re-prescrever, faz-se upsert, que zera `removedAt`. As consultas existentes de jogos liberados (games.service, patients.service, mobile) passam a filtrar `removedAt: null`.
- **Rationale**: hoje a remoção seria física (PK composta com cascade), o que viola a constituição VI (soft delete em saúde).

## R15. "Objetivos" do plano terapêutico (FR-052)

- **Decision**: na v1, `salvar_plano_terapeutico` manipula `startDate` e `status` (ACTIVE/PAUSED/COMPLETED). Os objetivos terapêuticos do plano são **derivados** dos jogos prescritos (`Game → GameExercise → Exercise → TherapeuticObjective`) e retornados por `plano_terapeutico_paciente`. Não há campo livre novo.
- **Rationale**: evita criar campo clínico de texto livre (risco LGPD/XSS) sem demanda explícita. Pode evoluir em outra spec.

## R16. Compatibilidade de Zod com o SDK MCP

- **Decision**: atualizar `zod` para `^3.25.x` no monorepo (versão mínima suportada pelo SDK MCP 1.x atual). Não há quebra de API: a 3.25 é retrocompatível com 3.24.
- **Rationale**: as tools recebem `inputSchema`/`outputSchema` Zod diretamente do `packages/shared`.

## R17. Hospedagem (Render free tier)

- **Decision**: manter o deploy atual, documentando o risco de **cold start** de 30 a 60 s após inatividade, o que impacta SC-006 e timeouts dos clientes MCP. Recomenda-se migrar `fono-api` para um plano pago (sem spin-down) antes do lançamento público. Novas env vars entram no `render.yaml`.
- **Rationale**: decisão de custo fora do escopo de engenharia, registrada como risco.

## R18. Telas no mobile

- **Decision**:
  - **"Conexões de IA" (PACIENTE/AUTONOMO)**: implementada em `apps/mobile/lib/features/ai_connections/` com client gerado.
  - **Confirmação de convite e "Conexões de IA" do PROFISSIONAL no mobile**: ficam bloqueadas até a feature `010-mobile-professional-access`. Os endpoints REST já nascem prontos para ela.
- **Rationale**: o app hoje bloqueia o perfil PROFISSIONAL (`role_blocked_page.dart`).
