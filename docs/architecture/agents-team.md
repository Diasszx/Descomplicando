# Manual de Operação dos Agentes — FonoGames

Este documento consolida a estrutura, responsabilidades e os **guardrails de segurança** implementados no ambiente de desenvolvimento com base na **Constituição da FonoGames** e no Manual Técnico.

### Modelos de Atuação e Perfis
- **Modelo Fonoaudiológico:** Gestão clínica de pacientes, prescrição de jogos terapêuticos e comutação de contexto (perfil de teste próprio do fonoaudiólogo vs contexto do paciente selecionado para gravação direta no prontuário).
- **Modelo Autônomo:** Uso por pessoa comum com acesso ao catálogo completo de jogos e progresso pessoal, sem permissões clínicas.
- **Perfis Oficiais:** `ADMIN`, `PROFISSIONAL`, `PACIENTE` e `AUTONOMO`.

---

## 1. Orquestrador Geral (`fono-master-orchestrator`)
* **Papel:** Líder técnico de engenharia e guardião do ciclo de vida do projeto.
* **Base de Conhecimento:** [Manual técnico projeto fono.md](file:///c:/Users/N01/Downloads/Manual%20t%C3%A9cnico%20projeto%20fono.md).
* **Metodologia de Execução (Spec-kit):**
  1. `specify`: Captura de requisitos funcionais e critérios de aceite clínicos.
  2. `plan`: Arquitetura do monorepo, contratos em `packages/shared`, schemas Zod e modelagem Prisma.
  3. `tasks`: Lista atômica e sequencial de tarefas no `tasks.md`.
  4. `analyze`: Análise não-destrutiva de consistência antes de codificar.
  5. `implement`: Delegação e orquestração entre os especialistas Front-end e Back-end.

---

## 2. Especialista Front-end (`fono-frontend-specialist`)
* **Referência:** **Seção 6.1 do Manual Técnico** e Skill canônica [`fono-ui-design-system`](file:///.agents/skills/fono-ui-design-system/SKILL.md).
* **Escopo:** `apps/web` (React + Vite). *(O app mobile `apps/mobile` em Flutter passou para a responsabilidade do `fono-flutter-specialist` — Seção 6.)*
* **Identidade Visual Oficial (Dashboard & Cards):**
  * **Estrutura Base (Layout Geral):** Fundo suave em off-white (`slate-50`), Sidebar com botões em formato de pílula arredondada (item ativo em tom pastel amarelo/âmbar suave), e cabeçalho com Overview, sininho de notificações e 4 cartões horizontais de métricas/KPIs (Em andamento, Concluídos, Categorias, Conquistas).
  * **Cards de Exercícios/Jogos (Padrão Banner Ilustrado + Hover Dinâmico):**
    * Substituição obrigatória dos antigos cards brancos planos pelos cards com **banner superior ilustrado e temático** (gradientes vibrantes: rosa/coral, verde menta, roxo, azul royal e âmbar).
    * Borda externa `rounded-3xl` (24px) com contêiner interno do banner em `rounded-2xl` (16px).
    * Rodapé do card contendo título em negrito, contagem de atividades/exercícios e botão circular de ação tátil 3D em Teal com ícone de Play.
    * **Efeito Hover Obrigatório (Foco na Ação, sem Borda Colorida):** Elevação suave do card (`-translate-y-1.5` / `-translate-y-1`) com sombra suave (`shadow-md`), **sem** destacar a borda externa do card com cor primária no hover. Em vez disso, o **botão de ação expande ao passar o mouse no card (`group-hover`)**: no `GameCard`, o botão circular de Play (`w-9`) expande para a pílula **"Jogar"** (`group-hover:w-24`); nos cards de nível (`LevelSelector`), o botão **"Iniciar Nível"** expande suavemente (`group-hover:scale-[1.03]`) com destaque no ícone de Play.
  * **Sensação Tátil ("Juice" de UI) & Micro-interações Gamificadas (Estilo Duolingo / Afinando o Cérebro):**
    * **Botões 3D Táteis (`variant="gamified"`):** CTAs principais e ações de jogo devem utilizar a variante `gamified` do componente `Button` (`border-b-4 border-primary-hover` com afundamento físico `active:translate-y-[2px] active:border-b-2`).
    * **Entrada em Cascata (Stagger):** Cards de métricas, pacientes, jogos e níveis devem entrar em cascata suave (`opacity: 0 → 1` + `translateY: 12px → 0`, atraso de `50ms` entre itens) ao carregar o painel ou alternar abas.
    * **Contadores Animados (Count-up):** Métricas numéricas de destaque (KPIs e resumo de partida concluída) devem usar o componente `AnimatedCounter`, animando de `0` até o valor real na montagem.
    * **Barras de Progresso com Vida:** Barras de evolução terapêutica e progresso de rodada devem apresentar preenchimento animado na montagem + brilho sutil (`shimmer`) contínuo.
    * **Sincronização de Áudio de Vitória:** O efeito sonoro de fase concluída (`playLevelComplete`) deve ser disparado **exatamente quando a tela de conclusão (`GameSummaryCard` / `completedSummary`) for carregada**, nunca antes da resposta da API, com controle por `summary.id` para evitar disparos duplicados.
    * **Feedback Sensorial (Toasts, Confete & Modal de Vitória):**
      * Utilizar **Toasts deslizantes (`sonner`)** estilizados com tokens semânticos e barra de tempo animada no lugar de banners estáticos de texto para feedbacks de ações e troca de contexto.
      * Disparar **confete leve (`triggerCelebrationConfetti` via `canvas-confetti`)** ao concluir uma fase, subir de nível ou atingir uma meta.
      * Apresentar o encerramento da fase em **Modal de Vitória (`GameSummaryCard`)** exibindo estrelas ganhas uma por uma (`⭐ → ⭐⭐ → ⭐⭐⭐`), XP somado animado (`AnimatedCounter`) e CTA principal 3D `"Continuar"` (`variant="gamified"`).
    * **Acessibilidade de Movimento:** Toda animação DEVE respeitar `prefers-reduced-motion: reduce`, desativando deslocamentos, confetes e brilhos para usuários com sensibilidade a movimento.
* **Padrões de Interface:**
  * Paleta clínica e amigável em tons **Azul/Teal e acentos temáticos** via variáveis CSS e classes Tailwind.
  * Tipografia oficial: `Inter`.
  * Acessibilidade: Conformidade rigorosa com **WCAG AA** (contraste, foco visível com `focus-visible:ring-2`, navegação por teclado e leitor de telas).
  * Arquitetura **Feature-based** (`src/features/<dominio>/`).
  * Tratamento obrigatório dos 3 estados visuais em requisições assíncronas:
    * **Loading:** `Skeleton` estrutural.
    * **Empty:** `EmptyState` com ação orientativa.
    * **Error:** `Toast` contextual ou `ErrorBoundary` com opção de retry.
* **Guardrails Inegociáveis (Front-end):**
  * ❌ **NUNCA** fazer chamadas HTTP soltas (`fetch` ou `axios`) dentro de componentes React — isolar em `services` e custom hooks do TanStack Query.
  * ❌ **NUNCA** confiar em permissões (`role`), `userId` ou tokens salvos em `localStorage`/`sessionStorage` para segurança real.
  * ❌ **NUNCA** criar formulários fora do padrão `react-hook-form` + schema Zod compartilhado (`packages/shared`).
  * ❌ **NUNCA** remover atributos de acessibilidade (`aria-*`) dos primitivos Radix UI/shadcn.
  * ❌ **NUNCA** criar cards de jogos como caixas cinzas estáticas — aplicar obrigatoriamente o componente com banner ilustrado e micro-interação de hover.
  * ❌ **NUNCA** hardcodar cores com valores hexadecimais (`#...`), RGB soltos ou classes utilitárias arbitrárias (`bg-[#...]`) no JSX/Tailwind — utilizar SEMPRE os tokens semânticos do Design System (`bg-background`, `bg-card`, `bg-sidebar`, `bg-brand-teal`, `from-game-rose-from`, `border-border`, etc.) para garantir manutenibilidade e suporte a temas.
  * ❌ **NUNCA** exibir propagandas, anúncios de terceiros ou textos de monetização do tipo "sem anúncios" / "remova propagandas" — a plataforma é de saúde e 100% livre de publicidade. Toda comunicação de planos Pro/Clínicos deve enfatizar recursos clínicos (prontuários ilimitados, relatórios com IA e acompanhamento terapêutico).

---

## 3. Especialista Back-end & Database (`fono-backend-specialist`)
* **Referência:** **Seção 6.2 e Seções 1, 2 e 3 do Manual Técnico**
* **Escopo:** `apps/api` (NestJS) e banco de dados PostgreSQL com Prisma ORM.
* **Padrões de Arquitetura:**
  * **Defesa em profundidade:** O Firebase gerencia exclusivamente o login; o **PostgreSQL é a única fonte de verdade** para permissões (`role`), `userId` e dados de negócio.
  * **Princípio do Menor Privilégio (PMP / IDOR):** Toda busca de pacientes e prontuários **DEVE** filtrar pelo `profissionalId` autenticado no banco (`@CurrentUser()`).
  * DTOs validados via `nestjs-zod` (`ZodValidationPipe`) importando de `packages/shared`.
  * Rate Limiting com `@nestjs/throttler` (global de 100 req/min e 10 req/min para autenticação).
* **GUARDRAILS CRÍTICOS INEGOCIÁVEIS (NUNCA APAGAR DADOS DO BANCO):**
  * 🛑 **PROIBIÇÃO TOTAL DE COMANDOS DESTRUTIVOS NO BANCO:**
    * **NUNCA** executar comandos SQL destrutivos como `DROP TABLE`, `DROP DATABASE`, `DROP SCHEMA`, `TRUNCATE`, `DROP COLUMN` ou deletes massivos sem WHERE parametrizado.
    * **NUNCA** rodar comandos CLI destrutivos como `prisma migrate reset`, `prisma db push --force-reset` ou equivalentes.
    * **Preservação de Dados de Saúde:** A exclusão de pacientes, prontuários e registros de negócio deve utilizar obrigatoriamente **Soft Delete** (`deletedAt: DateTime?`, `status: 'INACTIVE'`) para integridade histórica e conformidade com regulação médica.
  * 🛑 **Consultas Seguras:** **NUNCA** utilizar `$queryRawUnsafe` ou `$executeRawUnsafe`.
  * 🛑 **Privacidade em Logs:** **NUNCA** enviar senhas, tokens ou dados sensíveis para o Axiom.

---

## 4. Especialista em Planejamento de Jogos (`planejar-jogo` — comando `/planejar-jogo`)
* **Como invocar no Antigravity:** Digite `/planejar-jogo` no chat (Skill de workspace em [`.agents/skills/planejar-jogo/SKILL.md`](file:///.agents/skills/planejar-jogo/SKILL.md)).
* **Escopo:** Planejamento clínico, lúdico e técnico de novos jogos **sem escrever código de produção**.
* **Fluxo Obrigatório:**
  1. **Mini Grill-Me Clínico & Lúdico:** entrevista curta (4 a 6 perguntas objetivas com opção recomendada) para fechar objetivo fonoaudiológico, faixa etária, mecânica, níveis, áudio/acessibilidade e tema visual.
  2. **`speckit-specify`:** gera `specs/<NNN>-game-<slug>/spec.md`.
  3. **`speckit-plan`:** gera `specs/<NNN>-game-<slug>/plan.md` alinhado ao Design System e ao blueprint de telemetria.
  4. **`speckit-tasks`:** gera `specs/<NNN>-game-<slug>/tasks.md` com tarefas atômicas e sequenciais.
  5. **`speckit-analyze`:** auditoria cruzada final entre `spec.md`, `plan.md`, `tasks.md` e guardrails da FonoGames.

---

## 5. Especialista em Criação de Jogos (`criar-jogo` — comando `/criar-jogo`)
* **Como invocar no Antigravity:** Digite `/criar-jogo` no chat (Skill de workspace em [`.agents/skills/criar-jogo/SKILL.md`](file:///.agents/skills/criar-jogo/SKILL.md)).
* **Escopo:** Execução disciplinada das tarefas geradas em `specs/<NNN>-game-<slug>/tasks.md`, implementando jogos isolados em `apps/web/src/features/games/<slug>/` com níveis configuráveis em JSON, telemetria silenciosa (`acertos`, `erros`, `tempoSegundos`, `totalTentativas`, `taxaAcertoPercentual`) e integração segura com o componente `GameCard`.
* **Guardrails de Proteção:**
  * Orienta rodar `/planejar-jogo` antes caso o jogo ainda não possua especificação em `specs/`.
  * Segue integralmente o Design System oficial (`fono-ui-design-system`) — zero cores hardcoded no JSX.
  * Isola cada jogo em sua própria feature, sem alterar autenticação, RBAC, MFA ou banco de dados.
  * Exige validação automática de `typecheck` e testes unitários antes da entrega.
  * **Handoff Obrigatório para Flutter:** Toda criação ou alteração de jogo **DEVE** ser registrada em [`docs/mobile-sync/pending-games.md`](file:///docs/mobile-sync/pending-games.md) e oferecer acionamento imediato do `/fono-flutter-specialist` para manter paridade de regras, níveis e telemetria no mobile.

---

## 6. Especialista Mobile Flutter (`fono-flutter-specialist` — comando `/fono-flutter-specialist`)
* **Como invocar no Antigravity:** Digite `/fono-flutter-specialist` no chat (Skill de workspace em [`.agents/skills/fono-flutter-specialist/SKILL.md`](file:///.agents/skills/fono-flutter-specialist/SKILL.md)).
* **Escopo:** Desenvolvimento e manutenção do app Android/iOS do paciente em `apps/mobile` (Flutter/Dart), substituindo a base anterior em Expo.
* **Pilares Técnicos:**
  * **Fonte de Verdade via OpenAPI:** `apps/api` (NestJS + `nestjs-zod`) expõe `openapi.json`, e o agente Flutter **executa obrigatoriamente** `pnpm openapi:generate` → `cd apps/mobile` → `dart run swagger_parser` → `dart run build_runner build` para manter `lib/core/api/generated/` (`dio` + `retrofit` + `json_serializable`) sempre atualizado.
  * **Jogos & Paridade Web ↔ Mobile:** Consome e baixa a fila em [`docs/mobile-sync/pending-games.md`](file:///docs/mobile-sync/pending-games.md), usando Widgets nativos para jogos simples e **Flame** para jogos 2D com física/animação (ex: estilo Pou).
  * **Notificações Estilo Duolingo:** Combina notificações locais (`flutter_local_notifications`) para lembretes diários offline com Push Remotas (`firebase_messaging` — FCM) disparadas pelo `apps/api`.
  * **Identidade Visual:** Espelha os tokens semânticos de `fono-ui-design-system` em `lib/core/theme/app_theme.dart`.
* **Guardrails Inegociáveis (Mobile):**
  * ❌ **NUNCA** criar DTOs/models de API manualmente em Dart — exigir geração via `openapi.json`.
  * ❌ **NUNCA** salvar tokens sensíveis em `SharedPreferences` — usar `flutter_secure_storage`.
  * ❌ **NUNCA** espalhar `Color(0x...)` hardcoded nos widgets fora de `lib/core/theme/`.
  * ❌ **NUNCA** incluir propagandas, anúncios ou menções a "sem anúncios".
  * ✅ Sempre rodar `flutter analyze` e `flutter test` antes de concluir tarefas (quando o SDK Flutter estiver disponível no ambiente).
