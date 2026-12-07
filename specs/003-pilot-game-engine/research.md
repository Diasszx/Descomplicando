# Technical Research: Motor de Jogos e Jogo Piloto (Associação Som-Imagem)

**Feature**: `003-pilot-game-engine`  
**Date**: 2026-12-06

---

## 1. Runtime Híbrido de Execução de Jogos (`GameRunner`)

- **Decision**: Adotar um `GameRunner` central em `apps/web/src/features/games/components/game-runner.tsx` operando sob a interface única `GameEngineProps`, com coluna `runtime_type` (`INTERNAL | EXTERNAL_IFRAME`) no banco. No piloto, implementar exclusivamente o adaptador `INTERNAL` com carregamento sob demanda (`React.lazy`) por `slug` em um registro tipado (`GAME_ENGINE_REGISTRY`).
- **Rationale**: Atende integralmente à Constitution (TypeScript Zero-Any com `@fono/shared`, WCAG AA nativa, `helmet`/CSP sem afrouxamento de `frame-src` no MVP e telemetria confiável por tentativa) enquanto preserva o Princípio Aberto/Fechado (SOLID) para futuros jogos em Phaser, Godot ou Unity WebGL via `EXTERNAL_IFRAME`.
- **Alternatives considered**:
  - *Apenas jogos externos via `<iframe>` desde o início*: rejeitado por exigir protocolo `postMessage` versionado, flexibilização de CSP e maior fragilidade na captura de `ABANDONED` no MVP.
  - *Engine genérica sem código próprio por jogo*: rejeitada porque os jogos terapêuticos da FonoGames terão layouts e mecânicas próprias em código.

---

## 2. Tipagem Estrita de `game_levels.config` (Zero-Any com Zod Discriminado)

- **Decision**: Armazenar `config` como `Json` (`JSONB` no PostgreSQL) na tabela `game_levels`, mas **nunca** trafegar ou consumir `unknown`/`any` diretamente. Definir em `packages/shared/src/games/` schemas Zod discriminados por `mechanicType` (ex.: `SoundImageLevelConfigSchema` para `ASSOCIACAO`), validando na entrada da API (admin/seed) e na leitura/saída antes de passar `levelConfig` ao motor.
- **Rationale**: Cumpre os Princípios I e II da Constitution (Single Source of Truth em `packages/shared` e Zero-Any de ponta a ponta) e permite evoluir novas mecânicas (`MEMORIA`, `SEQUENCIA`) apenas adicionando novos ramos à união discriminada Zod.
- **Alternatives considered**:
  - *Tabelas relacionais específicas por mecânica (ex.: `sound_image_rounds`, `sound_image_options`)*: rejeitado por engessar o banco a cada nova mecânica criada.
  - *JSON livre sem schema Zod*: rejeitado por violar a Constitution (Zero-Any e validação centralizada).

---

## 3. Hospedagem de Áudios e Imagens no Supabase Storage

- **Decision**: Hospedar os arquivos `.mp3`/`.ogg` e imagens (`.webp`/`.png`/`.svg`) em um bucket público de leitura no **Supabase Storage** (plano gratuito). No banco (`game_levels.config`), persistir **apenas caminhos relativos** (ex.: `associacao-som-imagem/nivel-1/audio/bola.mp3`). No `apps/web`, validar `VITE_MEDIA_BASE_URL` via `WebEnvSchema` em `apps/web/src/lib/env.ts` e resolver a URL final por helper puro `resolveGameMediaUrl(relativePath)` (rejeitando path traversal `..` e URLs arbitrárias não esperadas).
- **Rationale**: Custo zero sem necessidade de cartão de crédito no início, CDN HTTPS pronta e total desacoplamento do provedor (migrar futuramente para Cloudflare R2 ou S3 exige alterar apenas `VITE_MEDIA_BASE_URL`). Em desenvolvimento/testes automatizados, `VITE_MEDIA_BASE_URL` pode apontar para `/mock-media` ou URL local de teste.
- **Alternatives considered**:
  - *Salvar URLs absolutas completas no banco*: rejeitado por gerar vendor lock-in e exigir migração de dados caso o provedor de storage mude.
  - *Versionar binários pesados de áudio/imagem no Git (`apps/web/public`)*: rejeitado pelo usuário (preferência por storage externo gratuito) e por inflar o repositório.

---

## 4. Telemetria Granular 1:N e Captura Confiável de `ABANDONED`

- **Decision**:
  - Dividir o ciclo da sessão em 3 operações REST explícitas:
    1. `POST /games/sessions` → cria `GameSession` com `status = IN_PROGRESS`, `startedAt = now()` e retorna `sessionId`.
    2. `POST /games/sessions/:sessionId/attempts` → persiste cada tentativa individual (`sequenceOrder`, `stimulusId`, `stimulusLabel`, `selectedOptionId`, `selectedOptionLabel`, `isCorrect`, `reactionTimeMs`) imediatamente após cada clique (com idempotência por `(sessionId, sequenceOrder)` para evitar duplicação por duplo clique ou retry).
    3. `PATCH /games/sessions/:sessionId/finish` → encerra a sessão com `status = COMPLETED` ou `ABANDONED`, calcula no servidor os totais consolidados (`correctCount`, `errorCount`, `totalAttempts`, `durationSeconds`, `accuracyPercentage`, tratando `totalAttempts = 0` → `0.00`) a partir das tentativas persistidas e grava `endedAt`.
  - Para **fechamento inesperado da aba/navegador**, registrar listeners em `pagehide` e `visibilitychange` (quando a partida está `IN_PROGRESS` e ainda não foi encerrada) disparando `fetch(url, { method: 'PATCH', headers: { Authorization, 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'ABANDONED' }), keepalive: true })`.
- **Rationale**:
  - Persistir tentativa a tentativa evita perda de dados em abandono repentino.
  - `fetch(..., { keepalive: true })` permite enviar o cabeçalho `Authorization: Bearer <token>` (algo que `navigator.sendBeacon` não suporta sem gambiarra de token na query string, o que violaria a Constitution!).
  - Calcular os agregados no backend a partir das tentativas registradas garante integridade clínica (SC-002) e impede adulteração pelo cliente.
- **Alternatives considered**:
  - *Enviar todas as tentativas apenas no final da partida*: rejeitado porque o fechamento abrupto da aba perderia todas as tentativas parciais (violando US3 / FR-010).
  - *`navigator.sendBeacon` com token na URL*: rejeitado por violar a Constitution (segurança/privacidade — nunca expor Bearer token em URL/logs).

---

## 5. Segurança Clínica, Context Switcher e Desbloqueio Sequencial

- **Decision**:
  - **Context Switcher (Frontend)**: Criar um `ClinicalContextProvider` em `apps/web/src/features/patients/context/` mantendo em memória (e opcionalmente em `sessionStorage` apenas como conveniência de UX, **nunca** como fonte de autorização) o `selectedPatient: { id, name } | null` exclusivamente para usuários com role `PROFISSIONAL`. Exibir o banner fixo (`ActivePatientBanner`) no catálogo e no `GameRunner` sempre que `selectedPatient !== null`, desabilitando troca de paciente durante uma partida `IN_PROGRESS`.
  - **Validação Anti-IDOR (Backend)**: Em `POST /games/sessions`, se `role === PROFISSIONAL` e `patientId` vier preenchido, consultar o PostgreSQL validando `patient.professional.userId === currentUser.id && patient.deletedAt === null`. Caso contrário, retornar `403 Forbidden`. A origem (`CLINICA_PRESENCIAL`, `CASA_REMOTO`, `TESTE_PROFISSIONAL_AUTONOMO`) é **derivada exclusivamente no backend** a partir de `currentUser.role` + presença de `patientId`, nunca aceita do body.
  - **Desbloqueio Sequencial para `PACIENTE`**:
    - O backend expõe em `GET /games/:slug` (e valida em `POST /games/sessions`) o status `isUnlocked` e `isCompleted` de cada nível.
    - Para `PACIENTE`: nível 1 (`levelNumber === 1`) está sempre desbloqueado se o jogo estiver prescrito em um `TherapeuticPlan` `ACTIVE`; nível `N > 1` está desbloqueado se existir ao menos uma `GameSession` com `status = COMPLETED` para o mesmo `patientId`, `gameId` e `levelNumber = N - 1`. Se tentar iniciar um nível bloqueado, a API retorna `403 Forbidden`.
    - Para `PROFISSIONAL` (inclusive atendendo um paciente) e `AUTONOMO`: todos os níveis ativos retornam `isUnlocked = true`.
- **Rationale**: Alinha 100% com o Princípio III da Constitution (PMP, prevenção de IDOR, `origin` derivada no servidor) e com a Clarificação Q3.
- **Alternatives considered**:
  - *Validar desbloqueio apenas no frontend*: rejeitado por permitir bypass direto via API.
  - *Tabela separada de `patient_level_unlocks`*: desnecessária no piloto, pois o desbloqueio sequencial é determinístico a partir de `game_sessions (patient_id, game_id, level_id, status = 'COMPLETED')`, com índice dedicado para consulta rápida.

---

## 6. Reprodução de Áudio Pré-gravado e Prevenção de Autoplay / Duplo Clique

- **Decision**: Encapsular a reprodução de áudio em um hook dedicado `useGameAudio` baseado em `HTMLAudioElement` nativo (sem dependência externa pesada no piloto), com estados explícitos (`idle | loading | playing | error`), cancelamento limpo ao desmontar/trocar rodada, botão acessível "Ouvir novamente" e disparo inicial após o clique explícito do usuário em "Iniciar Nível" (cumprindo política de autoplay dos navegadores). Durante a transição de feedback de acerto (ex.: 900ms), bloquear cliques adicionais (`isTransitioning = true`) para impedir registros duplicados.
- **Rationale**: Zero dependências externas novas, controle fino de erro de rede/mídia (Edge Case #1) e acessibilidade completa.
- **Alternatives considered**:
  - *Howler.js*: excelente para múltiplos canais simultâneos/sprites de áudio, mas desnecessário para 1 estímulo sonoro por rodada no piloto (pode ser adotado depois se jogos futuros precisarem de trilha + efeitos simultâneos).

---

## 7. Embaralhamento Determinístico-Testável (Fisher-Yates)

- **Decision**: Implementar função pura `shuffleArray<T>(items: readonly T[], rng?: () => number): T[]` (algoritmo Fisher-Yates) em `apps/web/src/features/games/engines/sound-image/utils.ts` para embaralhar tanto a ordem das 5 rodadas quanto a posição das opções visuais (2, 3 ou 4) ao iniciar cada partida. Aceitar `rng` injetável permite testes unitários 100% determinísticos sem flaky tests.
- **Rationale**: Cumpre a Clarificação Q4 e garante testes confiáveis no Vitest (Princípio IV da Constitution).
