---

description: "Task list for 005-fix-patient-registration"
---

# Tasks: Correção do Cadastro de Pacientes e Liberação Apenas de Jogos Existentes

**Input**: Design documents from `/specs/005-fix-patient-registration/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/patients-api.md`, `quickstart.md`

**Tests**: Incluídos conforme Princípio IV da Constituição (Test-First e Qualidade Automatizada para schemas Zod, serviços de negócio e componentes críticos).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos distintos, sem dependências de tarefas incompletas)
- **[Story]**: User Story atendida (`[US1]`, `[US2]`, `[US3]`)
- Caminhos exatos de arquivos incluídos em todas as tarefas

---

## Phase 1: Setup & Shared Contracts (Foundational)

**Purpose**: Definir contratos Zod compartilhados em `packages/shared` (Single Source of Truth) e preparar provisionamento de usuário no Firebase Admin SDK.

- [X] T001 Criar schemas Zod de pacientes (`PATIENT_AGE_GROUPS`, `PatientAgeGroupSchema`, `CreatePatientRequestSchema` com `name` 2..120 sanitizado sem HTML, `birthDate` YYYY-MM-DD válida não futura e >= 1900-01-01, `ageGroup`, `email` normalizado, `temporaryPassword` 8..128 com maiúscula e minúscula, `gameIds` array de UUIDs com mínimo 1 item deduplicado; `PatientReleasedGameSchema`, `PatientSummarySchema`, `PatientsListResponseSchema`, `CreatePatientResponseSchema`) em `packages/shared/src/patients/patients.schema.ts`
- [X] T002 Exportar domínio `patients` em `packages/shared/src/patients/index.ts` e reexportar em `packages/shared/src/index.ts`
- [X] T003 [P] Criar testes unitários dos schemas Zod de pacientes validando restrições de nome, data futura/inválida, e-mail, senha, `gameIds` vazio/duplicado e sanitização XSS em `packages/shared/src/patients/patients.schema.test.ts`
- [X] T004 [P] Adicionar métodos `createUser` (com `emailVerified: true` e tratamento de `auth/email-already-exists` para `ConflictException`) e `deleteUser` (compensação segura em rollback) em `apps/api/src/auth/firebase-admin.service.ts`
- [X] T005 [P] Adicionar DTOs Swagger (`CreatePatientRequestDto`, `CreatePatientResponseDto`, `PatientsListResponseDto`) via `createZodDto` em `apps/api/src/openapi/dto/api.dto.ts`

**Checkpoint**: Contratos compartilhados compilando e testados; Firebase Admin pronto para provisionamento e rollback.

---

## Phase 2: User Story 1 - Cadastrar paciente com persistência real e credenciais de acesso (Priority: P1) 🎯 MVP

**Goal**: Permitir que um fonoaudiólogo crie pacientes com persistência real no PostgreSQL + Firebase Auth, plano terapêutico ativo e jogos reais liberados, com isolamento por `professionalId` e compensação em erro.

**Independent Test**: Chamar `POST /patients` como `PROFISSIONAL` com dados válidos e UUID de jogo ativo, verificando criação de `User` (`role: 'PACIENTE'`, `emailVerified: true`, `mustChangePassword: true`), `Patient`, `TherapeuticPlan` (`ACTIVE`) e `TherapeuticPlanGame`, além de rejeição em e-mail duplicado, jogo inexistente/inativo e perfil não profissional.

### Implementation for User Story 1

- [X] T006 [US1] Implementar `listPatients(actor)` e `createPatient(actor, input)` em `apps/api/src/patients/patients.service.ts` (garantindo perfil `Professional`, validando unicidade de e-mail, validando que todos os `gameIds` existem com `isActive: true` e `deletedAt: null`, criando conta no Firebase Auth, executando transação Prisma com compensação `deleteUser` em caso de erro e registrando log estruturado sem senha)
- [X] T007 [US1] Expor endpoints `GET /patients` e `POST /patients` protegidos por `FirebaseAuthGuard`, `SessionReadyGuard`, `RolesGuard`, `@Roles('PROFISSIONAL')` e `ZodValidationPipe(CreatePatientRequestSchema)` em `apps/api/src/patients/patients.controller.ts`
- [X] T008 [P] [US1] Criar testes unitários de `PatientsService` cobrindo cadastro com sucesso, rejeição de jogos inexistentes/inativos, conflito de e-mail, compensação `deleteUser` em falha de transação, isolamento de carteira (`professionalId`) e bloqueio de perfil não profissional em `apps/api/src/patients/patients.service.spec.ts`
- [X] T009 [P] [US1] Expandir `patientsApiService` com `listPatients()` e `createPatient(input)` validando respostas com `PatientsListResponseSchema` e `CreatePatientResponseSchema` em `apps/web/src/features/patients/services/patients-api.service.ts`
- [X] T010 [P] [US1] Criar hooks TanStack Query `usePatients(enabled)` em `apps/web/src/features/patients/hooks/use-patients.ts` e `useCreatePatient()` (invalidando `PATIENTS_LIST_QUERY_KEY` e `CLINICAL_PATIENTS_QUERY_KEY`) em `apps/web/src/features/patients/hooks/use-create-patient.ts`

**Checkpoint**: API `GET /patients` e `POST /patients` + camada de serviço e hooks web prontos e testados.

---

## Phase 3: User Story 2 - Exibir somente jogos reais e ativos na seleção de acesso do paciente (Priority: P1)

**Goal**: Refatorar `PatientModal` para consumir exclusivamente `useGamesCatalog()` (`GET /games`), validar formulário com `react-hook-form` + `CreatePatientRequestSchema`, persistir via `useCreatePatient()` e eliminar qualquer lista fictícia de jogos.

**Independent Test**: Renderizar `PatientModal` com catálogo real mockado na suíte de testes e verificar que somente jogos retornados pela API são exibidos, que estados de loading/empty/error funcionam, que o submit envia os UUIDs reais para `POST /patients` e que erros de validação/conflito são exibidos sem fechar o modal.

### Implementation for User Story 2

- [X] T011 [US2] Refatorar `PatientModal` para usar `react-hook-form` + `zodResolver(CreatePatientRequestSchema)`, carregar somente jogos reais ativos via `useGamesCatalog()` com estados Loading (`Skeleton`), Empty e Error (com retry), enviar via `useCreatePatient()`, desabilitar envio durante mutação, exibir erros de API (409/400) no formulário e exibir confirmação clara das credenciais geradas em `apps/web/src/features/patients/components/patient-modal.tsx`
- [X] T012 [P] [US2] Remover constantes fictícias (`AVAILABLE_GAMES_CATALOG`, `INITIAL_PATIENTS`) e alinhar tipos auxiliares em `apps/web/src/features/patients/types.ts`
- [X] T013 [P] [US2] Criar testes unitários de `PatientModal` validando exibição exclusiva de jogos reais do catálogo, estado vazio sem jogos, validação de formulário e submissão via API em `apps/web/src/features/patients/components/patient-modal.test.tsx`

**Checkpoint**: Modal de cadastro 100% real, acessível, sem jogos fictícios e com cobertura de testes.

---

## Phase 4: User Story 3 - Acessar e gerenciar a carteira real de pacientes no painel do profissional (Priority: P2)

**Goal**: Conectar a tela real de gestão de pacientes à navegação oficial do profissional (`/pacientes`), listar exclusivamente pacientes persistidos via `usePatients()` com estados Loading/Empty/Error e integrar seleção de contexto clínico (`useClinicalContext`).

**Independent Test**: Navegar como `PROFISSIONAL` para `/pacientes`, confirmar ausência de pacientes fictícios, visualizar estado vazio ou cards reais com jogos liberados, selecionar paciente para atendimento e ir para `/jogos` mantendo o contexto ativo.

### Implementation for User Story 3

- [X] T014 [US3] Refatorar `PatientsView` para consumir `usePatients()` (TanStack Query) e `useClinicalContext()`, removendo `INITIAL_PATIENTS`, tratando estados Loading (`Skeleton`), Empty (com CTA para cadastrar primeiro paciente) e Error (com retry), exibindo jogos reais liberados de cada paciente e abrindo `PatientModal` em `apps/web/src/features/patients/components/patients-view.tsx`
- [X] T015 [US3] Criar página `PatientsPage` envolvendo `PatientsView` no `RoleHomeShell` do profissional em `apps/web/src/features/patients/pages/patients-page.tsx`
- [X] T016 [US3] Registrar rota `/pacientes` protegida por `RoleRouteGuard allowedRoles={['PROFISSIONAL']}` em `apps/web/src/app/App.tsx` e conectar links de navegação "Meus Pacientes" em `apps/web/src/features/auth/pages/role-home-pages.tsx` e `apps/web/src/features/games/components/games-app-shell.tsx`
- [X] T017 [US3] Atualizar `DashboardView` para remover dados fictícios de pacientes (`INITIAL_RECENT_PATIENTS`) e alinhar o painel autônomo (sem ferramentas clínicas para `AUTONOMO`, conforme Constituição) em `apps/web/src/features/dashboard/components/dashboard-view.tsx`

**Checkpoint**: Fluxo completo de gestão e cadastro de pacientes funcionando ponta a ponta no painel do profissional.

---

## Phase 5: Polish & Validation

**Purpose**: Garantir qualidade automatizada completa (testes, lint, typecheck e build do monorepo).

- [X] T018 Executar testes unitários em `@fono/shared`, `@fono/api` e `@fono/web` (`pnpm test`) e corrigir qualquer falha
- [X] T019 Executar `pnpm lint` e `pnpm build` em todo o monorepo garantindo zero erros de TypeScript ou ESLint

---

## Dependencies & Execution Order

- **Phase 1 (T001–T005)**: Bloqueia fases seguintes. T003, T004 e T005 podem rodar em paralelo após T001/T002.
- **Phase 2 (T006–T010)**: T006 → T007 no backend; T008, T009 e T010 em paralelo.
- **Phase 3 (T011–T013)**: Depende de T009/T010; T012 e T013 em paralelo após T011.
- **Phase 4 (T014–T017)**: Depende de T011 e T010; T014 → T015 → T016 e T017 em paralelo.
- **Phase 5 (T018–T019)**: Validação final após todas as fases.
