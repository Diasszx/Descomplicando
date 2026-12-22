# Research: Sincronização de Jogos Terapêuticos no Aplicativo Mobile

**Feature**: `006-mobile-games-sync` | **Date**: 2026-12-22

---

## 1. Contratos de API (OpenAPI → Dart) e Impacto no Backend

- **Decision**: Reutilizar integralmente os endpoints REST já existentes no `apps/api` e o `GamesClient` + DTOs já gerados em `apps/mobile/lib/core/api/generated/games/` via `swagger_parser`, rodando o pipeline `pnpm openapi:generate` → `dart run swagger_parser` → `dart run build_runner build` apenas para confirmar sincronia antes da implementação.
- **Rationale**: A inspeção de `apps/mobile/lib/core/api/generated/games/games_client.dart` e seus modelos confirma que os 7 endpoints necessários (`listGamesCatalog`, `getGameBySlug`, `startGameSession`, `recordGameAttempt`, `finishGameSession`, `listGameSessionHistory`, `getGameSessionDetail`) e até a `sealed class GameDetailResponseDtoLevelsItemConfig` (com `rounds` e `options` tipados) já estão gerados e tipados em Dart. Isso atende 100% à Regra de Ouro #1 da Constituição v2.4.0 (zero DTOs manuais em Dart) sem exigir alterações no backend ou migrations no PostgreSQL.
- **Alternatives considered**: Criar novos endpoints específicos para mobile (ex.: `/mobile/games`). Rejeitado porque duplica regras de autorização e viola o princípio de Single Source of Truth; `GET /games`, `GET /games/:slug` e `POST /games/sessions` já aplicam isolamento de plano terapêutico, desbloqueio sequencial e origem `CASA_REMOTO` automaticamente para `role === 'PACIENTE'`.

---

## 2. Reprodução de Áudio (Estímulos Remotos e Efeitos Sonoros Locais)

- **Decision**: Adotar o pacote `audioplayers` (`^6.x`) encapsulado atrás de uma abstração `GameAudioPlayer` / `GameFeedbackAudioService` injetável via Riverpod em `apps/mobile/lib/core/audio/`.
- **Rationale**: O jogo "Associação Som-Imagem" precisa reproduzir (a) áudios de estímulo via URL remota (`UrlSource` resolvido por `MEDIA_BASE_URL` + `audioPath`) com repetição ilimitada e (b) efeitos sonoros curtos (`AssetSource` para `assets/sounds/success.wav`, `error.wav`, `level-complete.wav`, reaproveitando os arquivos já existentes em `apps/web/public/sounds/`). O `audioplayers` suporta Android e iOS nativamente, tem API direta para fontes remotas e assets locais, permite controle independente de mute para efeitos sonoros (FR-006) e facilita injeção de fakes em `flutter test` sem depender de plataforma nativa.
- **Alternatives considered**:
  - `just_audio`: excelente para streaming longo/playlists, mas traz overhead maior para efeitos curtos simultâneos e exige configuração extra de `audio_session` para sons curtos de UI.
  - `flutter_tts` como mecanismo principal: rejeitado como fonte primária porque a web utiliza os áudios clínicos gravados em `audioPath` com paridade pedagógica; TTS pode ser considerado futuramente como fallback opcional, mas o fallback obrigatório imediato é o aviso discreto + botão de repetir + rótulo visual acessível (`stimulusLabel` / `option.label`).

---

## 3. Resolução de URLs de Mídia no Mobile (`MEDIA_BASE_URL`)

- **Decision**: Introduzir um utilitário dedicado `resolveGameMediaUrl(String relativePath, {String? baseUrl})` em `apps/mobile/lib/core/config/media_url.dart`, configurado via `--dart-define=MEDIA_BASE_URL=...` (com fallback para `kApiBaseUrl` quando não definido), validando contra path traversal (`..`, URLs absolutas inesperadas ou protocolo não seguro em release).
- **Rationale**: Espelha exatamente `apps/web/src/lib/media-url.ts` (`resolveGameMediaUrl`), mantendo os caminhos relativos (`coverImagePath`, `audioPath`, `imagePath`) desacoplados do host de armazenamento (CDN/R2/S3/Render). Também alinha-se com o padrão já existente em `dio_client.dart` (`kApiBaseUrl` via `String.fromEnvironment`).
- **Alternatives considered**: Hardcodar URLs absolutas no app ou duplicar todas as imagens/áudios de níveis no bundle APK. Rejeitado porque níveis e estímulos são gerenciados dinamicamente pelo backend/admin e não devem exigir rebuild do app a cada novo conteúdo clínico.

---

## 4. Motor de Jogos no Flutter: Widgets Nativos vs. Flame para `sound-image`

- **Decision**: Implementar o jogo baseline `sound-image` (`Associação Som-Imagem`) com **Widgets Flutter nativos + animações implícitas respeitando `MediaQuery.disableAnimations`**, sobre um `GameEngineRegistry` extensível por `mechanicType` / `slug` que suportará futuros jogos 2D em **Flame** sem refatoração do runner.
- **Rationale**: Conforme a skill `fono-flutter-specialist`, widgets Flutter nativos são a escolha recomendada para jogos de cards/associação/sequência porque oferecem acessibilidade nativa de primeira classe (`Semantics`, foco por leitor de tela TalkBack/VoiceOver, alvos >= `48x48dp`, layout responsivo em celulares e tablets) e testes de widget rápidos e determinísticos. O `GameRunner` ficará desacoplado da engine concreta via interface `GameEngineWidget` + `GameEngineRegistry`, deixando o terreno pronto para jogos futuros baseados em `flame`.
- **Alternatives considered**: Reescrever `sound-image` dentro de um `FlameGame` canvas. Rejeitado porque perderia semântica nativa de acessibilidade e adicionaria complexidade desnecessária para um grid de cards interativos.

---

## 5. Navegação, Isolamento de Rotas e Interceptação de Saída (`PopScope`)

- **Decision**: Expandir `appRouterProvider` (`go_router`) em `apps/mobile/lib/app/app_router.dart` para aceitar rotas autenticadas sob `/shell` e `/games/:slug` (e `/games/:slug/play`), mantendo o guard reativo que impede acesso sem `AuthAuthenticated`. Durante uma partida ativa, usar `PopScope(canPop: false, onPopInvokedWithResult: ...)` para interceptar o botão voltar físico/gesto do sistema e exibir o diálogo de confirmação antes de enviar `PATCH /games/sessions/{sessionId}/finish` com `status: abandoned`.
- **Rationale**: Atualmente `app_router.dart` redireciona qualquer rota diferente de `/shell` de volta para `/shell` quando `AuthAuthenticated`. Permitir `/games/:slug` dentro do branch `AuthAuthenticated` preserva 100% da proteção de autenticação e bloqueio de roles (`PROFISSIONAL`/`ADMIN`), enquanto habilita navegação limpa com deep link interno e interceptação segura do botão voltar (FR-008).
- **Alternatives considered**: Abrir jogos via `Navigator.push` imperativo sem registrar rotas no `GoRouter`. Rejeitado porque dificulta deep linking futuro (ex.: notificações FCM levando direto para um jogo recém-liberado) e quebra a consistência do roteamento declarativo.

---

## 6. Ciclo de Vida do App, Inatividade e Sincronização de Estado (Riverpod)

- **Decision**:
  - Registrar `gamesClientProvider` em `apps/mobile/lib/core/api/api_providers.dart` e criar `GamesRepository` + providers Riverpod (`gamesCatalogProvider`, `gameDetailProvider(slug)`, `gameHistoryProvider`, `gameSessionControllerProvider`).
  - Ao encerrar uma sessão (`completed` ou `abandoned`), invalidar automaticamente `gameDetailProvider(slug)` (para refletir o desbloqueio imediato do próximo nível para `PACIENTE`) e `gameHistoryProvider` (para atualizar a aba Progresso sem reiniciar o app).
  - Observar `WidgetsBindingObserver.didChangeAppLifecycleState` na tela da partida para pausar imediatamente qualquer áudio quando o app entrar em `paused`/`inactive`/`hidden`, preservando o estado da rodada atual.
- **Rationale**: Garante consistência imediata entre a aba Jogos, o desbloqueio sequencial de níveis e a aba Progresso (US2, US3, US4), além de respeitar os edge cases de ciclo de vida mobile e o `InactivityTracker` de 30 minutos já ativo no app.
- **Alternatives considered**: Manter estado de histórico e níveis em variáveis locais de `StatefulWidget`. Rejeitado porque exige recarregamento manual entre abas e dificulta testes unitários isolados.
