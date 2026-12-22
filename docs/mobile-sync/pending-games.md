# Fila de Sincronia de Jogos — Web ↔ Mobile (Flutter)

Este arquivo é o **manifesto oficial de handoff** entre o agente de jogos web (`/criar-jogo`) e o agente especialista mobile (`/fono-flutter-specialist`).

> **Regra:** Toda vez que `/criar-jogo` criar um novo jogo ou alterar regras pedagógicas, níveis, pontuação, critérios de estrela, áudio ou telemetria em `apps/web`, **um novo item DEVE ser registrado aqui** antes de encerrar a tarefa.
> Ao sincronizar o jogo no Flutter (`apps/mobile`), o `/fono-flutter-specialist` marca o item como `[x]`.

---

## Formato Padrão de Registro

```markdown
- [ ] **<slug>** (`<NNN>-game-<slug>`) — `<CRIADO | ALTERADO>` em `YYYY-MM-DD`
  - **Spec:** `specs/<NNN>-game-<slug>/spec.md`
  - **Origem (Web):** `apps/web/src/features/games/<path>`
  - **O que mudou:** resumo objetivo das regras, níveis, áudio, pontuação ou telemetria afetados.
  - **Impacto no contrato da API (`openapi.json`):** `Não` | `Sim — descrever campos alterados`
  - **Status Flutter:** Pendente
```

---

## Pendências Atuais

- [x] **sound-image** (`006-mobile-games-sync`) — `SINCRONIZADO` em `2026-12-22`
  - **Spec:** `specs/006-mobile-games-sync/spec.md`
  - **Origem (Web):** `apps/web/src/features/games/engines/sound-image`
  - **O que mudou:** Portado para Flutter com paridade integral de regras pedagógicas (embaralhamento de rodadas/opções, reprodução automática + repetição ilimitada do áudio do estímulo, alternativa visual acessível, regra "tentar até acertar", feedback acolhedor e telemetria `CASA_REMOTO`), catálogo real respeitando plano terapêutico do `PACIENTE`, seleção de níveis com desbloqueio sequencial, saída segura (`PopScope`) e histórico na aba Progresso.
  - **Arquivos Dart:** `lib/core/config/media_url.dart`, `lib/core/audio/game_audio_player.dart`, `lib/core/audio/feedback_sounds_service.dart`, `lib/core/widgets/fono_game_card.dart`, `lib/features/games/data/games_repository.dart`, `lib/features/games/application/{games_providers,game_session_controller}.dart`, `lib/features/games/engines/{game_engine_registry.dart,sound_image/sound_image_shuffle.dart,sound_image/sound_image_game_widget.dart}`, `lib/features/games/presentation/{pages/game_detail_page.dart,pages/game_play_page.dart,widgets/*}`, `lib/features/shell/presentation/tabs/{games_tab,progress_tab}.dart`.
  - **Impacto no contrato da API (`openapi.json`):** `Não` (consumo estrito do `GamesClient` gerado em `lib/core/api/generated/games/`).
  - **Status Flutter:** Concluído (`flutter analyze` sem issues e 46/46 testes passando em `flutter test`).
