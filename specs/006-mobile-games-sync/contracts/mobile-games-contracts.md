# Contracts: Sincronização de Jogos Mobile (`apps/mobile` ↔ `apps/api`)

**Feature**: `006-mobile-games-sync` | **Date**: 2026-12-22

---

## 1. Contrato HTTP (OpenAPI → `GamesClient` gerado)

Todos os endpoints exigem `Authorization: Bearer <firebase_id_token>` (injetado automaticamente pelo `createFonoDio` em `apps/mobile/lib/core/api/dio_client.dart`).

| Operação | Método & Rota | Método Dart (`GamesClient`) | Request DTO | Response DTO | Regras de Acesso (`PACIENTE` / `AUTONOMO`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Listar catálogo | `GET /games` | `listGamesCatalog()` | — | `GameCatalogResponseDto` | `PACIENTE`: somente jogos ativos no plano `ACTIVE`. `AUTONOMO`: todos os jogos ativos. |
| Detalhar jogo e níveis | `GET /games/{slug}` | `getGameBySlug(slug: slug)` | — | `GameDetailResponseDto` | `403` se `PACIENTE` não tiver o jogo liberado no plano ativo. `isUnlocked` sequencial para `PACIENTE`. |
| Iniciar sessão | `POST /games/sessions` | `startGameSession(body: ...)` | `StartGameSessionRequestDto(gameId, levelId)` | `StartGameSessionResponseDto` | Servidor define `origin: CASA_REMOTO` (`PACIENTE`) ou `AUTONOMO`. `403` se nível bloqueado ou jogo não liberado. |
| Registrar tentativa | `POST /games/sessions/{sessionId}/attempts` | `recordGameAttempt(sessionId: ..., body: ...)` | `RecordGameAttemptRequestDto` | `GameAttemptResponseDto` | Valida propriedade da sessão e `status == IN_PROGRESS`. |
| Encerrar sessão | `PATCH /games/sessions/{sessionId}/finish` | `finishGameSession(sessionId: ..., body: ...)` | `FinishGameSessionRequestDto(status)` | `GameSessionSummaryDto` | `status`: `completed` ou `abandoned`. Retorna métricas consolidadas. |
| Listar histórico | `GET /games/sessions/history` | `listGameSessionHistory(limit: ...)` | Query `limit` (opcional, padrão `20`) | `GameSessionHistoryResponseDto` | Retorna sessões do próprio usuário/paciente ordenadas por data decrescente. |

---

## 2. Contrato de Rotas Internas (`GoRouter`)

| Rota | Tela | Guard | Comportamento |
| :--- | :--- | :--- | :--- |
| `/shell` | `PatientShellPage` | `AuthAuthenticated` | Abas `Jogos` (`GamesTab`), `Progresso` (`ProgressTab`) e `Perfil` (`ProfileTab`). |
| `/games/:slug` | `GameDetailPage` | `AuthAuthenticated` | Carrega `GET /games/{slug}`, exibe cabeçalho do jogo e seletor de níveis (`LevelSelector`). |
| `/games/:slug/play` | `GamePlayPage` (via `extra` ou query `levelId`) | `AuthAuthenticated` | Executa a partida com `PopScope`, `GameRunner` e engine registrada para o `mechanicType`/`slug`. |

---

## 3. Contrato da Interface de Engine Mobile (`GameEngineRegistry`)

Para manter extensibilidade entre engines em Widgets nativos (como `sound-image`) e futuras engines em **Flame**:

```dart
typedef GameAttemptCallback = void Function(RecordGameAttemptRequestDto attempt);

/// Contrato comum para qualquer engine de jogo renderizada pelo GameRunner.
abstract interface class GameEngineDescriptor {
  /// Identificador de mecânica/slug suportado (ex.: 'ASSOCIACAO' / 'associacao-som-imagem').
  bool supports(GameDetailResponseDto game, GameDetailResponseDtoLevelsItem level);

  /// Constrói o widget da partida recebendo callbacks de telemetria e encerramento.
  Widget build({
    required BuildContext context,
    required GameDetailResponseDto game,
    required GameDetailResponseDtoLevelsItem level,
    required String Function(String relativePath) resolveMediaUrl,
    required GameAttemptCallback onAttempt,
    required VoidCallback onComplete,
    required VoidCallback onAbortRequest,
    required bool isSfxMuted,
  });
}
```

Se nenhum `GameEngineDescriptor` suportar um jogo retornado pelo catálogo (ex.: `runtimeType == externalIframe` ou mecânica futura ainda não portada), o `GameDetailPage` / `GamePlayPage` exibe o estado informativo **"Disponível em breve no aplicativo"** (FR-011) sem crash.

---

## 4. Contrato de Resolução de Mídia

- **Variável de build**: `--dart-define=MEDIA_BASE_URL=<https://...>`
- **Fallback**: Se `MEDIA_BASE_URL` não for informado, usa `kApiBaseUrl` (mesmo host da API).
- **Validação**: Rejeita caminhos vazios, `..` (path traversal) ou esquemas inválidos, retornando URL normalizada `${baseUrl.withoutTrailingSlash}/${relativePath.withoutLeadingSlash}`.

---

## 5. Contrato de Mapeamento de Erros HTTP no Mobile

| Código HTTP | Significado | Ação na UI Mobile |
| :--- | :--- | :--- |
| `401 Unauthorized` | Token expirado ou sessão revogada | Delega ao fluxo de autenticação existente (força reautenticação segura). |
| `403 Forbidden` | Jogo removido do plano terapêutico ou nível bloqueado | Exibe mensagem amigável explicando a restrição, invalida `gamesCatalogProvider` e oferece botão para voltar à aba Jogos. |
| `404 Not Found` | Jogo ou nível indisponível/inativo | Exibe estado informativo com botão para voltar ao catálogo atualizado. |
| Erro de rede / timeout | Sem conexão ou oscilação | Exibe card/alerta de erro com botão **Tentar novamente** preservando estado local (ex.: retry de `finishGameSession` sem perder a partida). |
