# Implementation Plan: Correção do Cadastro de Pacientes e Liberação Apenas de Jogos Existentes

**Branch**: `005-fix-patient-registration` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/005-fix-patient-registration/spec.md`

## Summary

Corrigir integralmente o fluxo de cadastro e listagem de pacientes na FonoGames, substituindo os dados e jogos fictícios em memória por persistência real ponta a ponta:
- **Contratos compartilhados (`packages/shared`)**: schemas Zod para cadastro (`CreatePatientRequestSchema`), resposta de paciente com jogos liberados (`PatientSummarySchema`, `PatientsListResponseSchema`, `CreatePatientResponseSchema`) e validação estrita de e-mail, senha, data de nascimento e UUIDs de jogos.
- **Backend (`apps/api`)**: endpoints `GET /patients` e `POST /patients` protegidos por `FirebaseAuthGuard`, `SessionReadyGuard` e `RolesGuard` (`PROFISSIONAL`), validando existência e status ativo dos jogos no PostgreSQL, provisionando conta no Firebase Auth (`emailVerified: true`, `mustChangePassword: true` no Postgres) com compensação automática (`deleteUser`) em caso de falha de transação.
- **Frontend Web (`apps/web`)**: rota oficial `/pacientes` integrada ao menu do profissional (`ProfissionalHomePage` e `GamesAppShell`), `PatientsView` consumindo `GET /patients` via TanStack Query com estados explícitos de Loading/Empty/Error e integração com `ClinicalContext`, e `PatientModal` refatorado com `react-hook-form` + Zod compartilhado consumindo exclusivamente os jogos reais ativos de `GET /games` (`useGamesCatalog`) e chamando `POST /patients` (`useCreatePatient`).

## Technical Context

**Language/Version**: TypeScript 5.x (estrito, zero-`any`), Node.js 22+
**Primary Dependencies**:
- `packages/shared`: Zod
- `apps/api`: NestJS, Prisma ORM, `nestjs-zod`, `@nestjs/swagger`, Firebase Admin SDK
- `apps/web`: React 18+, Vite, React Router, Tailwind CSS, shadcn/ui (Radix UI), React Hook Form (`@hookform/resolvers/zod`), TanStack Query, Axios, Sonner, Lucide Icons
**Storage**: PostgreSQL via Prisma ORM (tabelas existentes `users`, `professionals`, `patients`, `therapeutic_plans`, `therapeutic_plan_games`, `games` — sem necessidade de migration destrutiva) + Firebase Authentication
**Testing**: Vitest (unitários em `packages/shared`, `apps/api`, `apps/web`) + Testing Library (componentes web)
**Target Platform**: Web (desktop/mobile responsivo) + REST API Node.js
**Project Type**: Monorepo (pnpm workspaces / Turborepo) — `packages/shared`, `apps/api`, `apps/web`
**Performance Goals**: Cadastro de paciente concluído em < 2s; listagem da carteira e catálogo de jogos em < 500ms em rede padrão
**Constraints**: Zero `any`, zero dados/jogos mockados, zero cores hardcodadas no JSX, isolamento estrito por `professionalId` (prevenção de IDOR), logs livres de senhas/tokens
**Scale/Scope**: Fluxo completo de carteira clínica do profissional (`PROFISSIONAL`) em 1 feature vertical (`shared` + `api` + `web`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Status | Conformidade |
|---|---|---|
| **I. Monorepo e Contratos Compartilhados** | ✅ PASS | Todos os schemas Zod e tipos de pacientes são definidos em `packages/shared/src/patients/` e consumidos por `apps/api` (`nestjs-zod` + OpenAPI DTOs) e `apps/web` (`react-hook-form` + Axios service). |
| **II. Tipagem Estrita (Zero-Any)** | ✅ PASS | Zero `any`. Inferência estrita via `z.infer<typeof ...>` e validação runtime de payloads externos. |
| **III. Segurança, Menor Privilégio e IDOR** | ✅ PASS | `FirebaseAuthGuard` (`checkRevoked: true`) + `SessionReadyGuard` + `RolesGuard` (`@Roles('PROFISSIONAL')`). Identidade obtida exclusivamente via `@CurrentUser()`. Pacientes filtrados estritamente pelo `professionalId` do ator. Sanitização contra XSS nos schemas Zod. |
| **IV. Test-First e Qualidade Automatizada** | ✅ PASS | Testes unitários para schemas Zod (`packages/shared`), `PatientsService` (`apps/api`) e `PatientModal` (`apps/web`), além de `tsc --noEmit`, `lint` e `build`. |
| **V. Frontend Feature-based & Design System** | ✅ PASS | `apps/web/src/features/patients/` com separação `components/`, `hooks/`, `pages/`, `services/`. Tokens semânticos do Design System, acessibilidade WCAG AA, estados Loading/Empty/Error explícitos, zero anúncios. |
| **VI. Banco de Dados Relacional** | ✅ PASS | Usa Prisma ORM parametrizado nas tabelas existentes (`users`, `professionals`, `patients`, `therapeutic_plans`, `therapeutic_plan_games`, `games`), respeitando `deletedAt: null`. |
| **VII. Observabilidade e Privacidade** | ✅ PASS | Logs estruturados sem senhas temporárias, sem tokens e sem dados sensíveis de saúde. |

*Re-check pós-design (Phase 1)*: ✅ Todos os gates permanecem aprovados sem violações ou exceções.

## Project Structure

### Documentation (this feature)

```text
specs/005-fix-patient-registration/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── patients-api.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
├── index.ts
└── patients/
    ├── index.ts
    ├── patients.schema.ts
    └── patients.schema.test.ts

apps/api/src/
├── auth/
│   └── firebase-admin.service.ts
├── openapi/dto/
│   └── api.dto.ts
└── patients/
    ├── patients.controller.ts
    ├── patients.service.ts
    └── patients.service.spec.ts

apps/web/src/
├── app/
│   └── App.tsx
└── features/
    ├── auth/pages/
    │   └── role-home-pages.tsx
    ├── dashboard/components/
    │   └── dashboard-view.tsx
    ├── games/components/
    │   └── games-app-shell.tsx
    └── patients/
        ├── components/
        │   ├── patient-modal.tsx
        │   ├── patient-modal.test.tsx
        │   └── patients-view.tsx
        ├── hooks/
        │   ├── use-clinical-patients.ts
        │   ├── use-create-patient.ts
        │   └── use-patients.ts
        ├── pages/
        │   └── patients-page.tsx
        └── services/
            └── patients-api.service.ts
```

**Structure Decision**: Arquitetura monorepo já estabelecida no repositório (`packages/shared` + `apps/api` + `apps/web`), adicionando o domínio `patients` em `packages/shared` e completando o módulo `patients` em `apps/api` e `apps/web`.

## Complexity Tracking

Nenhuma violação à Constituição identificada.
