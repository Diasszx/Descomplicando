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

- [ ] **sound-image** (`sound-image`) — `EXISTENTE (Baseline)` em `2026-12-22`
  - **Origem (Web):** `apps/web/src/features/games/engines/sound-image`
  - **O que mudou:** Engine de jogo já existente na web antes da migração de `apps/mobile` para Flutter. Precisa ser portada para `apps/mobile/lib/features/games/sound_image/` mantendo paridade de regras, níveis e telemetria (`CASA_REMOTO`).
  - **Impacto no contrato da API (`openapi.json`):** Verificar/expor endpoints de jogos, níveis e sessões no Swagger do `apps/api`.
  - **Status Flutter:** Pendente (aguardando inicialização do projeto Flutter em `apps/mobile`).
