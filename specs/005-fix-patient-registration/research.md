# Research & Technical Decisions: 005-fix-patient-registration

## 1. Diagnóstico da causa raiz do cadastro de pacientes quebrado

- **Decision**: Substituir o estado local mockado (`INITIAL_PATIENTS`, `AVAILABLE_GAMES_CATALOG`, `INITIAL_RECENT_PATIENTS`) por endpoints reais (`GET /patients`, `POST /patients`) e consumo do catálogo oficial (`GET /games`).
- **Rationale**:
  1. `apps/api/src/patients/patients.controller.ts` só expunha `GET /patients/context-options`; não existia criação nem listagem detalhada de pacientes.
  2. `apps/web/src/features/patients/components/patient-modal.tsx` lia a constante estática `AVAILABLE_GAMES_CATALOG` (5 jogos fictícios inexistentes no banco) e gerava um objeto fake em memória (`p-${Date.now()}`), sem persistir no PostgreSQL nem criar conta no Firebase Auth.
  3. `apps/web/src/features/auth/pages/role-home-pages.tsx` (`ProfissionalHomePage`) possuía item "Meus Pacientes" na sidebar sem rota associada.
- **Alternatives considered**: Manter mock no frontend enquanto cria apenas API — rejeitado porque violaria diretamente a solicitação do usuário.

## 2. Provisionamento de credenciais do paciente no Firebase Auth + PostgreSQL

- **Decision**: Estender `FirebaseAdminService` com `createUser({ email, password, displayName, emailVerified: true })` e `deleteUser(uid)`. No `PatientsService.createPatient`:
  1. Validar antecipadamente (antes de tocar no Firebase): duplicidade de e-mail no PostgreSQL, existência/atividade de todos os `gameIds` solicitados e existência do perfil `Professional` (com inicialização segura caso o usuário `PROFISSIONAL` ainda não possua registro na tabela `professionals`).
  2. Criar usuário no Firebase Auth com `emailVerified: true` (tratando `auth/email-already-exists` como `409 Conflict`).
  3. Executar transação Prisma (`$transaction`) criando `User` (`role: 'PACIENTE'`, `emailVerified: true`, `mustChangePassword: true`, `firebaseUid`), `Patient`, `TherapeuticPlan` (`status: 'ACTIVE'`) e `TherapeuticPlanGame` para cada `gameId`.
  4. Em caso de falha na transação Prisma, chamar `firebaseAdminService.deleteUser(uid)` em bloco `catch` (compensação) para não deixar conta órfã no Firebase.
- **Rationale**: Garante atomicidade lógica entre Firebase Auth e PostgreSQL, evita contas órfãs e permite que o paciente faça login imediatamente com as credenciais geradas pelo profissional (e troque a senha no primeiro acesso via `mustChangePassword: true`, conforme `auth-state.helper.ts`).
- **Alternatives considered**: Criar usuário apenas no Postgres sem Firebase UID — rejeitado porque o paciente não conseguiria autenticar no login real sem criar conta separadamente e cairia no bloqueio de `emailVerified`.

## 3. Schema de banco de dados (Zero Migration Risk)

- **Decision**: Reutilizar integralmente as tabelas já migradas em `apps/api/prisma/schema.prisma`: `User`, `Professional`, `Patient`, `TherapeuticPlan`, `TherapeuticPlanGame` e `Game`.
- **Rationale**: Todos os campos essenciais de negócio (`name`, `birthDate`, `ageGroup`, `email`, `firebaseUid`, `mustChangePassword`, `status`, `releasedGames`) já existem no schema Prisma atual. Evitar novas colunas desnecessárias elimina risco de drift de migrations em staging/produção e mantém compatibilidade imediata.
- **Alternatives considered**: Adicionar colunas extras de anamnese (`clinicalCondition`, `activeObjective`, `responsiblePhone`) — adiado para uma feature futura de prontuário clínico completo.

## 4. Fonte única de jogos no modal de cadastro

- **Decision**: `PatientModal` consome `useGamesCatalog()` (`GET /games`), que para o perfil `PROFISSIONAL` retorna exclusivamente os registros de `Game` com `isActive: true` e `deletedAt: null` do PostgreSQL.
- **Rationale**: Elimina 100% dos jogos fictícios e garante paridade absoluta entre os jogos exibidos na prescrição e os jogos efetivamente jogáveis no sistema.
- **Alternatives considered**: Criar endpoint separado `/patients/available-games` — rejeitado porque `GET /games` já entrega exatamente `GameCatalogResponse` com `id`, `slug`, `name`, `description`, `categoryLabel`, `mechanicType`, `levelsCount` filtrado por `isActive: true` e `deletedAt: null`.
