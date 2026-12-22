# Implementation Plan: Sincronização de Jogos Terapêuticos no Aplicativo Mobile

**Branch**: `006-mobile-games-sync` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/006-mobile-games-sync/spec.md`

## Summary

Sincronizar o fluxo completo de jogos terapêuticos da FonoGames para o aplicativo mobile Flutter (`apps/mobile`), substituindo os placeholders estáticos das abas **Jogos** e **Progresso** por telas alimentadas em tempo real pelo `GamesClient` gerado via OpenAPI (`apps/api/openapi.json`). A entrega inclui:
1. Catálogo real de jogos respeitando rigorosamente o plano terapêutico do perfil `PACIENTE` e acesso livre para `AUTONOMO`.
2. Tela de detalhes e seleção de níveis com desbloqueio sequencial para `PACIENTE`.
3. `GameRunner` + `GameEngineRegistry` extensível com a engine nativa baseline **Associação Som-Imagem (`sound-image`)** em paridade exata com a web (embaralhamento, reprodução/repetição de estímulo sonoro, alternativa visual acessível, regra "tentar até acertar", feedback acolhedor e saída segura com `PopScope`).
4. Telemetria ponta a ponta (`POST /games/sessions`, `POST /games/sessions/{id}/attempts`, `PATCH /games/sessions/{id}/finish`) com atualização automática da aba **Progresso** e baixa oficial do item `sound-image` em `docs/mobile-sync/pending-games.md`.

## Technical Context

**Language/Version**: Dart `^3.13.2` / Flutter (channel stable)

**Primary Dependencies**:
- Já instaladas em `apps/mobile/pubspec.yaml`: `flutter_riverpod ^3.5.0`, `dio ^5.11.1`, `retrofit ^4.10.0`, `json_annotation ^4.12.0`, `go_router ^18.2.1`, `flutter_secure_storage ^11.2.0`, `firebase_core`, `firebase_auth`
- Nova dependência de runtime: `audioplayers ^6.1.0` (estímulos sonoros remotos via URL + efeitos locais `assets/sounds/*.wav`)
- Ferramentas de geração/dev já instaladas: `swagger_parser`, `build_runner`, `json_serializable`, `retrofit_generator`, `flutter_lints`

**Storage**: Nenhum banco local ou persistência de DTOs em cache. Sessão de autenticação permanece em `flutter_secure_storage` (já entregue em `004-mobile-patient-auth`); PostgreSQL via `apps/api` é a única fonte de verdade para planos terapêuticos, jogos, níveis, sessões e histórico.

**Testing**: `flutter test` (testes unitários de repository, controllers Riverpod, utilitários de shuffle/media URL e testes de widget de catálogo, níveis, `SoundImageGame`, `GameRunner` e `ProgressTab`) + `flutter analyze`.

**Target Platform**: Android (API 24+) e iOS (14+) via Flutter.

**Project Type**: Mobile app (`apps/mobile`) dentro do monorepo Turborepo/pnpm da FonoGames, consumindo `apps/api` via contratos OpenAPI gerados.

**Performance Goals**:
- 60 fps estáveis nas transições de cards, barra de progresso e feedback de rodadas.
- Reprodução responsiva do áudio do estímulo e registro não-bloqueante de tentativas (com flush garantido antes do `finish`).

**Constraints**:
- Zero DTOs manuais em Dart (consumo estrito de `apps/mobile/lib/core/api/generated/games/`).
- Zero cores hexadecimais (`Color(0xFF...)`) fora de `lib/core/theme/app_theme.dart`.
- Zero propagandas ou menções a anúncios.
- Alvos de toque mínimos de `48x48dp`, `Semantics` labels e respeito a `MediaQuery.disableAnimations`.
- Zero alterações de schema Prisma ou backend (todos os endpoints já existem no `apps/api` e no `openapi.json`).

**Scale/Scope**: 1 jogo baseline completo (`associacao-som-imagem`), 2 abas atualizadas (`GamesTab`, `ProgressTab`), 2 novas rotas autenticadas (`/games/:slug`, `/games/:slug/play`) e arquitetura `GameEngineRegistry` pronta para receber novos jogos nativos ou Flame.

## Constitution Check

*GATE: Evaluated before Phase 0 research and re-checked after Phase 1 design.*

| Princípio Constitucional (v2.4.0) | Status | Evidência de Conformidade |
| :--- | :---: | :--- |
| **I. Monorepo e Contratos Compartilhados (OpenAPI → Dart)** | ✅ PASS | Consome exclusivamente `GamesClient` e DTOs gerados em `lib/core/api/generated/games/` a partir de `apps/api/openapi.json`. Nenhum DTO manual em Dart; nenhum import direto de `apps/web` ou `apps/api`. |
| **II. Tipagem Estrita (Zero-Any / Zero `Map<String, dynamic>` improvisado)** | ✅ PASS | Usa classes e `sealed class` fortemente tipadas geradas pelo `swagger_parser` (`GameDetailResponseDtoLevelsItemConfigObject`, enums de `status`, `theme`, `mechanicType`). |
| **III. Segurança em Profundidade e Menor Privilégio** | ✅ PASS | Autorização de plano terapêutico e desbloqueio sequencial permanecem 100% no PostgreSQL/`apps/api`. Token Firebase continua exclusivamente em `flutter_secure_storage` via interceptor do `dio_client.dart`. Rotas `/games/*` protegidas por `AuthAuthenticated` no `GoRouter`. |
| **IV. Test-First e Qualidade Automatizada (CI/CD)** | ✅ PASS | Plano exige `flutter analyze` + `flutter test` cobrindo estados assíncronos, regras pedagógicas de `sound-image`, saída `abandoned`, bloqueio `403` e aba `ProgressTab`. |
| **V. Design System Canônico, Acessibilidade e Zero Anúncios** | ✅ PASS | Usa exclusivamente `Theme.of(context).colorScheme` e `context.fonoTheme` (`app_theme.dart`). Cards temáticos (`gameRose`, `gameEmerald`, `gamePurple`, `gameBlue`, `gameAmber`), alvos >= `48x48dp`, `Semantics` e `MediaQuery.disableAnimations`. Zero anúncios. |
| **VI. Banco de Dados Relacional e Migrations Controladas** | ✅ PASS | Nenhuma alteração de schema necessária; reutiliza tabelas `games`, `game_levels`, `game_sessions` e `game_attempts` já migradas. |
| **VII. Observabilidade e Privacidade** | ✅ PASS | Nenhum log de token ou dado sensível no cliente; telemetria clínica trafega somente pelos endpoints autenticados oficiais. |
| **Guardrail `fono-flutter-specialist` (Fila de Paridade)** | ✅ PASS | Inclui atualização obrigatória do item `sound-image` para `[x]` em `docs/mobile-sync/pending-games.md` ao concluir a implementação. |

**Gate Result (Post-Design)**: ✅ APROVADO sem violações (tabela de *Complexity Tracking* não necessária).

## Project Structure

### Documentation (this feature)

```text
specs/006-mobile-games-sync/
├── spec.md                              # Especificação funcional (/speckit-specify)
├── checklists/
│   └── requirements.md                  # Checklist de qualidade da especificação
├── plan.md                              # Este documento (/speckit-plan)
├── research.md                          # Decisões técnicas e trade-offs (Phase 0)
├── data-model.md                        # Modelos de estado Riverpod e mapeamento de DTOs (Phase 1)
├── contracts/
│   └── mobile-games-contracts.md        # Contratos HTTP, GoRouter, GameEngineRegistry e erros (Phase 1)
├── quickstart.md                        # Roteiro de validação ponta a ponta (Phase 1)
└── tasks.md                             # A ser gerado por /speckit-tasks (Phase 2)
```

### Source Code (repository root)

```text
apps/mobile/
├── pubspec.yaml                         # + audioplayers e declaração de assets/sounds/
├── assets/
│   └── sounds/                          # Cópia dos SFX clínicos (success.wav, error.wav, level-complete.wav)
├── lib/
│   ├── app/
│   │   └── app_router.dart              # Expandir guard AuthAuthenticated para /games/:slug e /games/:slug/play
│   ├── core/
│   │   ├── api/
│   │   │   ├── api_providers.dart       # + gamesClientProvider
│   │   │   └── generated/games/         # Gerado via OpenAPI (NÃO editar manualmente)
│   │   ├── audio/
│   │   │   ├── game_audio_player.dart   # Abstração testável sobre audioplayers (URL + assets + lifecycle pause)
│   │   │   └── feedback_sounds_service.dart # SFX de acerto/erro/conclusão com toggle de mute independente
│   │   ├── config/
│   │   │   └── media_url.dart           # resolveGameMediaUrl com --dart-define=MEDIA_BASE_URL e sanitização
│   │   └── widgets/
│   │       └── fono_game_card.dart      # Card temático reutilizável espelhando GameCard da web (Design System)
│   └── features/
│       ├── games/
│       │   ├── data/
│       │   │   └── games_repository.dart        # Encapsula GamesClient gerado + mapeamento de erros HTTP
│       │   ├── domain/
│       │   │   ├── game_error_mapper.dart       # Traduz DioException (403, 404, rede) em mensagens amigáveis
│       │   │   ├── game_session_state.dart      # Estados imutáveis da sessão/runner
│       │   │   └── progress_summary_metrics.dart # Agregação de métricas para ProgressTab
│       │   ├── application/
│       │   │   ├── games_providers.dart         # gamesCatalogProvider, gameDetailProvider, gameHistoryProvider
│       │   │   └── game_session_controller.dart # Notifier: start, recordAttempt (com tracking), finish + retry + invalidação
│       │   ├── engines/
│       │   │   ├── game_engine_registry.dart    # Registry extensível (Widgets nativos hoje, Flame no futuro)
│       │   │   └── sound_image/
│       │   │       ├── sound_image_shuffle.dart # Shuffle puro e determinístico (paridade com web/utils.ts)
│       │   │       └── sound_image_game_widget.dart # Engine nativa "Associação Som-Imagem" com acessibilidade
│       │   └── presentation/
│       │       ├── pages/
│       │       │   ├── game_detail_page.dart    # Detalhe do jogo + LevelSelector + fallback "Em breve"
│       │       │   └── game_play_page.dart      # Runner com PopScope, controle de SFX, lifecycle e GameSummaryCard
│       │       └── widgets/
│       │           ├── level_selector_list.dart # Lista de níveis com badges de bloqueado/concluído
│       │           ├── game_summary_card.dart   # Resumo final (acertos, tentativas, taxa %, tempo, ações)
│       │           └── exit_game_dialog.dart    # Confirmação de saída segura (abandoned)
│       └── shell/
│           └── presentation/
│               └── tabs/
│                   ├── games_tab.dart           # Substitui placeholder pelo catálogo real (loading/empty/error/refresh)
│                   └── progress_tab.dart        # Substitui placeholder pelo histórico real + resumo de evolução
└── test/
    ├── core/
    │   └── config/media_url_test.dart
    └── features/
        ├── games/
        │   ├── domain/sound_image_shuffle_test.dart
        │   ├── application/game_session_controller_test.dart
        │   ├── engines/sound_image_game_widget_test.dart
        │   └── presentation/
        │       ├── game_detail_page_test.dart
        │       └── game_play_page_test.dart
        └── shell/
            ├── games_tab_widget_test.dart
            └── progress_tab_widget_test.dart

docs/mobile-sync/
└── pending-games.md                     # Atualizar item sound-image para [x] ao concluir implementação
```

**Structure Decision**: Adotada a estrutura *feature-based* padrão do `apps/mobile` (`core/` + `features/games/` + integração em `features/shell/presentation/tabs/`), mantendo separação estrita entre camada de dados (`GamesClient` gerado → `GamesRepository`), estado (`flutter_riverpod` Notifiers/Providers), engines desacopladas (`GameEngineRegistry` + `engines/sound_image/`) e UI (`presentation/pages` e `presentation/widgets`), em total conformidade com a skill `/fono-flutter-specialist` e a Constituição v2.4.0.

## Complexity Tracking

Nenhuma violação constitucional identificada. Todas as escolhas arquiteturais seguem diretamente a stack oficial e os contratos OpenAPI já presentes no repositório.
