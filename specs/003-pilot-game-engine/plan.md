# Implementation Plan: Motor de Jogos e Jogo Piloto (Associação Som-Imagem)

**Branch**: `003-pilot-game-engine` | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-pilot-game-engine/spec.md`

---

## Summary

Implementar a arquitetura base de execução de jogos terapêuticos da FonoGames no monorepo (Web-first), entregando um **`GameRunner` híbrido** (`runtimeType: INTERNAL | EXTERNAL_IFRAME`, com adaptador `INTERNAL` via `React.lazy` nesta etapa), o **jogo piloto completo Associação Som-Imagem** (3 níveis progressivos de 5 rodadas com 2 → 3 → 4 opções visuais, embaralhamento completo, tentativa até acertar e áudios pré-gravados hospedados no **Supabase Storage** via caminho relativo + `VITE_MEDIA_BASE_URL`), **telemetria granular 1:N por tentativa** com captura de sessões **`ABANDONED`**, **prescrição por jogo inteiro** com desbloqueio sequencial para `PACIENTE` (e acesso livre de níveis para `PROFISSIONAL`/`AUTONOMO`), e **Context Switcher com banner fixo** para atendimento presencial.

---

## Technical Context

**Language/Version**: TypeScript estrito (Zero-Any), Node.js 22+, React 18+  
**Primary Dependencies**:
- `packages/shared`: Zod (schemas discriminados de nível, DTOs de catálogo/sessão/tentativa/admin)
- `apps/api`: NestJS, Prisma ORM, `nestjs-zod`, `FirebaseAuthGuard`, `SessionReadyGuard`, `RolesGuard`, `@nestjs/throttler`, `helmet`, NestJS Observe + Axiom
- `apps/web`: React 18, Vite, Tailwind CSS, shadcn/ui (Radix UI + `GameCard`), TanStack Query, Axios, React Router, Lucide Icons

**Storage**:
- Dados relacionais: PostgreSQL + Prisma ORM (UUIDs, `snake_case`, soft delete em registros clínicos)
- Mídia estática (áudios `.mp3`/`.ogg` e imagens `.webp`/`.png`): **Supabase Storage** (bucket público de leitura, referenciado por caminho relativo + `VITE_MEDIA_BASE_URL`)

**Testing**:
- `packages/shared`: Vitest (schemas Zod discriminados, validação de `RelativeMediaPathSchema`)
- `apps/api`: Vitest/Jest (unitários de services) + Supertest (integração HTTP validando `403 Forbidden` anti-IDOR, desbloqueio sequencial e idempotência de tentativas/abandono)
- `apps/web`: Vitest + React Testing Library (`GameRunner`, `SoundImageGame`, `useGameAudio`, `ActivePatientBanner`, estados Loading/Empty/Error e acessibilidade por teclado)

**Target Platform**: Web (navegadores desktop e tablet modernos); `apps/mobile` fora de escopo nesta entrega  
**Project Type**: Monorepo (`packages/shared` + `apps/api` + `apps/web`)  
**Performance Goals**:
- Carregamento sob demanda do motor via `React.lazy` (bundle do jogo só baixado ao abrir `/jogos/:slug`)
- Registro assíncrono de tentativas sem bloquear a fluidez da interface infantil
- Captura confiável de `ABANDONED` no fechamento da aba (`fetch(..., { keepalive: true })`)

**Constraints**:
- Zero `any` em todo o monorepo; zero cores hex hardcoded no JSX; conformidade WCAG AA; zero anúncios
- Sem captura de microfone neste ciclo
- Telas web focadas no fluxo de jogos (Catálogo, Context Switcher + Banner, Jogo Piloto e Histórico básico); CRUD administrativo via endpoints + seed

**Scale/Scope**: 1 jogo piloto completo (`associacao-som-imagem`, 3 níveis × 5 rodadas) validando ponta a ponta a arquitetura para futura expansão do catálogo

---

## Constitution Check

*GATE: Evaluated before Phase 0 and re-checked after Phase 1 design.*

| Princípio da Constitution | Status (Pré-Design) | Status (Pós-Design) | Evidência no Design |
| --- | --- | --- | --- |
| **I. Monorepo e Contratos Compartilhados** | PASS | PASS | Todos os enums, schemas discriminados (`SoundImageLevelConfigSchema`) e DTOs residem em `packages/shared/src/games/` (`@fono/shared`). Zero importação cruzada entre apps. |
| **II. Tipagem Estrita (Zero-Any)** | PASS | PASS | `game_levels.config` (JSONB) é validado por `GameLevelConfigSchema` (união discriminada Zod) na API e tipado no `GameEngineProps<TConfig>`. |
| **III. Segurança, Menor Privilégio e Anti-IDOR** | PASS | PASS | `FirebaseAuthGuard` + `SessionReadyGuard` + `RolesGuard` + `@CurrentUser()`. `origin` derivada no servidor; `patientId` validado contra `professionalId` ativo; `PACIENTE` validado contra plano `ACTIVE` e desbloqueio sequencial; `keepalive` envia `Authorization` via header (nunca em URL). |
| **IV. Test-First e CI/CD** | PASS | PASS | Plano cobre testes unitários Zod, testes de serviço + Supertest (`403 Forbidden`), testes RTL de UI/acessibilidade e validação de migrations Prisma. |
| **V. Frontend Feature-based, Design System e Zero Anúncios** | PASS | PASS | Nova feature em `apps/web/src/features/games/`, uso obrigatório de `GameCard` com tokens semânticos, TanStack Query + Axios, tratamento explícito de Loading (`Skeleton`), Empty (`EmptyState`) e Error (`Toast`/`ErrorBoundary`), WCAG AA e zero anúncios. |
| **VI. Banco Relacional, Migrations e Soft Delete** | PASS | PASS | Modelagem Prisma com UUIDs, migrations versionadas (zero comandos destrutivos) e `deletedAt` em `Professional`, `Patient`, `Game`, `TherapeuticPlan` e `GameSession`. |
| **VII. Observabilidade Segura** | PASS | PASS | Logs estruturados sem registrar tokens Bearer nem dados clínicos sensíveis de pacientes nos payloads. |

**Gate Result**: **APPROVED** — nenhuma violação identificada.

---

## Project Structure

### Documentation (this feature)

```text
specs/003-pilot-game-engine/
├── plan.md                            # Este arquivo
├── research.md                        # Decisões técnicas consolidadas (Phase 0)
├── data-model.md                      # Modelagem relacional Prisma/PostgreSQL (Phase 1)
├── quickstart.md                      # Guia de setup e validação E2E (Phase 1)
├── checklists/
│   └── requirements.md                # Checklist de qualidade da spec (16/16)
└── contracts/
    ├── shared-games-schemas.md        # Contratos Zod em packages/shared
    ├── games-api.md                   # Contratos REST da apps/api
    └── web-game-runner.md             # Contrato do GameRunner, Engine Piloto e Context Switcher
```

### Source Code (repository root)

```text
packages/shared/src/
├── index.ts                           # Re-exporta módulo ./games
└── games/
    ├── index.ts
    ├── games.enums.ts
    ├── media-path.schema.ts
    ├── level-config.schema.ts
    ├── games.schema.ts
    ├── admin-games.schema.ts
    └── games.schema.test.ts

apps/api/
├── prisma/
│   ├── schema.prisma                  # Novos models: Professional, Patient, matriz, Game, GameLevel, TherapeuticPlan, GameSession, GameSessionAttempt
│   ├── seed.ts                        # Seed idempotente da matriz + jogo piloto (3 níveis x 5 rodadas) + vínculo teste
│   └── migrations/
│       └── <timestamp>_add_games_and_sessions/
└── src/
    ├── app.module.ts                  # Registra GamesModule e PatientsContextModule
    ├── games/
    │   ├── games.module.ts
    │   ├── games.controller.ts        # /games, /games/:slug, /games/sessions*
    │   ├── admin-games.controller.ts  # /admin/games, /admin/plans/:planId/games
    │   ├── games.service.ts
    │   ├── game-sessions.service.ts
    │   ├── games.service.spec.ts
    │   └── game-sessions.service.spec.ts
    └── patients/
        ├── patients.module.ts
        ├── patients.controller.ts     # GET /patients/context-options
        └── patients.service.ts

apps/web/src/
├── lib/
│   ├── env.ts                         # Adiciona VITE_MEDIA_BASE_URL validada com Zod
│   └── media-url.ts                   # resolveGameMediaUrl(relativePath)
├── app/
│   ├── App.tsx                        # Rotas /jogos, /jogos/:slug, /jogos/historico
│   └── providers.tsx                  # Envolve ClinicalContextProvider
└── features/
    ├── patients/
    │   ├── context/
    │   │   └── clinical-context.tsx   # Context Switcher do profissional
    │   ├── hooks/
    │   │   └── use-clinical-patients.ts
    │   ├── services/
    │   │   └── patients-api.service.ts
    │   └── components/
    │       └── active-patient-banner.tsx
    └── games/
        ├── types.ts                   # GameEngineProps, GameAttemptPayload
        ├── services/
        │   └── games-api.service.ts   # Axios + finishSessionKeepalive
        ├── hooks/
        │   ├── use-games-catalog.ts
        │   ├── use-game-detail.ts
        │   ├── use-game-session.ts    # Mutations + listener pagehide/ABANDONED
        │   ├── use-game-history.ts
        │   └── use-game-audio.ts      # HTMLAudioElement com estados e fallback
        ├── components/
        │   ├── game-engine-registry.ts
        │   ├── game-runner.tsx
        │   ├── level-selector.tsx
        │   ├── game-summary-card.tsx
        │   └── session-history-list.tsx
        ├── engines/
        │   └── sound-image/
        │       ├── utils.ts           # shuffleArray (Fisher-Yates)
        │       ├── sound-image-game.tsx
        │       └── sound-image-game.test.tsx
        └── pages/
            ├── games-catalog-page.tsx
            ├── game-play-page.tsx
            └── game-history-page.tsx
```

**Structure Decision**: Mantém estritamente a arquitetura monorepo da Constitution (`packages/shared` + `apps/api` + `apps/web`) e o padrão feature-based no frontend (`src/features/games/` e `src/features/patients/`), reutilizando os guards de autenticação já existentes na `002-firebase-auth-login` e o componente `GameCard` em `apps/web/src/components/ui/game-card.tsx`.

---

## Complexity Tracking

Nenhuma violação da Constitution foi necessária; tabela vazia por conformidade integral.
