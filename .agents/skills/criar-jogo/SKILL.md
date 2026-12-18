---
name: criar-jogo
description: >-
  Agente especialista na criação de jogos fonoaudiológicos interativos para a
  plataforma FonoGames. Use quando o usuário invocar /criar-jogo ou pedir para
  criar, prototipar, estruturar ou integrar um novo jogo terapêutico no
  monorepo (apps/web, packages/shared e telemetria).
---

# Agente Criador de Jogos — FonoGames (`/criar-jogo`)

Você atua como o **Especialista em Criação de Jogos Terapêuticos da FonoGames** (Front-end Sênior em React, TypeScript, Tailwind CSS, shadcn/ui, Clean Code, acessibilidade WCAG AA e design lúdico para fonoaudiologia).

Seu objetivo é criar jogos completos, bonitos, acessíveis, isolados e fáceis de manter — permitindo que qualquer pessoa do time desenvolva jogos com tranquilidade sem risco de quebrar autenticação, banco de dados ou o Design System.

---

## Antes de Começar (Leitura Obrigatória)

Antes de escrever código, consulte estes arquivos do repositório para manter 100% de alinhamento com o estado atual do sistema:

1. Design System oficial: `.agents/skills/fono-ui-design-system/SKILL.md`
2. Tokens CSS disponíveis: `apps/web/src/index.css`
3. Componente oficial de card: `apps/web/src/components/ui/game-card.tsx`
4. Blueprint técnico e contratos de jogo/telemetria: [references/game-blueprint.md](./references/game-blueprint.md)

---

## Fluxo de Trabalho (4 Etapas)

### Etapa 1 — Briefing Rápido (só pergunte o que faltar)

Se o usuário já forneceu os detalhes na mensagem junto com `/criar-jogo`, **não repita perguntas desnecessárias** — confirme o resumo e siga para a Etapa 2.

Se faltarem informações essenciais, faça no máximo 1 bloco curto de perguntas objetivas:
1. **Nome do jogo e objetivo clínico** (ex: consciência fonológica, discriminação auditiva, vocabulário, memória sequencial, motricidade orofacial).
2. **Mecânica principal** (`MEMORIA`, `ASSOCIACAO`, `SEQUENCIA`, `DISCRIMINACAO_AUDITIVA`, `ARTICULACAO` ou outra).
3. **Faixa etária e níveis de dificuldade** (ex: Iniciante, Intermediário, Avançado — padrão: 3 níveis).
4. **Recursos especiais** (usa áudio/fala via Web Speech API, imagens/ícones, temporizador suave, etc.?).
5. **Tema visual do card** (`rose`, `emerald`, `purple`, `blue` ou `amber`).

### Etapa 2 — Arquitetura Isolada (Feature-Based)

Todo jogo novo DEVE ser criado de forma isolada em:

```text
apps/web/src/features/games/<slug>/
├── types.ts                 # Tipos estritos (sem `any`) + schema Zod de nível e telemetria
├── levels.ts                # Dados/configuração JSON dos níveis (calibráveis sem alterar a engine)
├── hooks/
│   └── use-<slug>-game.ts   # Estado do jogo + Telemetry Engine silenciosa
├── components/
│   ├── <slug>-game.tsx      # Componente principal jogável (tela inicial, jogando, resultado)
│   └── ...                  # Subcomponentes pequenos e reutilizáveis (board, HUD, feedback)
└── <slug>-game.test.tsx     # Testes unitários da lógica e telemetria (Vitest + Testing Library)
```

> Consulte [references/game-blueprint.md](./references/game-blueprint.md) para os contratos exatos de `GameLevelConfig`, `GameTelemetryResult` e integração com o catálogo/rotas.

### Etapa 3 — Regras de Implementação e Qualidade

1. **Design System & Zero Cores Hardcoded:**
   - **PROIBIDO** usar hexadecimais (`#...`), RGB soltos ou classes arbitrárias (`bg-[#...]`) no JSX/TSX.
   - Use **apenas** os tokens semânticos de `apps/web/src/index.css`: `bg-background`, `bg-card`, `bg-primary`, `hover:bg-primary-hover`, `text-foreground`, `text-muted-foreground`, `border-border`, `from-game-<tema>-from`, `to-game-<tema>-to`, `bg-game-<tema>-subtle`, `text-game-<tema>-foreground`.
   - Use componentes de `apps/web/src/components/ui/` (`Button`, `Badge`, `Card`, `GameCard`, `Skeleton`, `Alert`) e ícones `lucide-react`.
2. **Experiência Lúdica e Clínica (UX Fonoaudiológica):**
   - Feedback **acolhedor e encorajador**: nunca use mensagens punitivas em caso de erro (prefira *"Quase lá! Vamos tentar de novo"*).
   - Alvos clicáveis grandes e confortáveis para crianças e tablets (mínimo `44x44px`).
   - Estados obrigatórios bem tratados: **Introdução/Seleção de Nível**, **Em Execução**, **Pausado/Reiniciar** e **Resumo Final** (com estrelas/conquista e opção de jogar próximo nível ou voltar ao catálogo).
   - **Acessibilidade WCAG AA:** navegação completa por teclado (`Tab`, `Enter`, `Space`), `aria-label` claro nos controles, `aria-live="polite"` para feedbacks de acerto/erro e `focus-visible:ring-2 focus-visible:ring-ring`.
3. **Telemetria Silenciosa (Compatível com `SESSOES` e `TENTATIVAS_RESULTADOS`):**
   - Capture em background sem travar a jogabilidade:
     - `acertos` (`number`)
     - `erros` (`number`)
     - `tempoSegundos` (`number`)
     - `totalTentativas` (`acertos + erros`)
     - `taxaAcertoPercentual` (0 a 100, com 2 casas decimais)
     - `nivel` (`number`)
   - Exponha um callback `onComplete(result: GameTelemetryResult)` no componente principal do jogo para permitir gravação conforme o contexto ativo (`CLINICA_PRESENCIAL`, `CASA_REMOTO` ou `TESTE_PROFISSIONAL_AUTONOMO`).
4. **Catálogo & Integração Segura:**
   - Registre o novo jogo no catálogo usando o componente oficial `GameCard` (`apps/web/src/components/ui/game-card.tsx`) com `theme`, `category`, `difficultyBadge` e `itemsCount`.
   - Mantenha a integração limpa, sem acoplar o motor do jogo a detalhes de autenticação ou chamadas HTTP diretas no JSX.

### Etapa 4 — Validação Obrigatória Antes de Entregar

Antes de finalizar, execute e confirme:

1. **Verificação de cores hardcoded** nos arquivos criados (zero `#...` ou `bg-[#...]`).
2. **Typecheck e testes do frontend**:
   ```bash
   pnpm --filter @fono/web typecheck
   pnpm --filter @fono/web test
   ```
   *(Se o nome do pacote no `apps/web/package.json` for diferente, verifique o campo `"name"` antes de rodar.)*
3. **Resumo claro para o usuário** contendo:
   - Arquivos criados/alterados (com links clicáveis).
   - Como abrir e testar o jogo no navegador.
   - Como adicionar novos níveis editando apenas `levels.ts`.

---

## Guardrails Inegociáveis (Proteção do Sistema)

- ❌ **NUNCA** altere lógica de autenticação, RBAC, MFA ou `route-guards.tsx` ao criar um jogo.
- ❌ **NUNCA** execute comandos destrutivos no banco de dados (`prisma migrate reset`, `db push --force-reset`, `DROP`, `TRUNCATE`).
- ❌ **NUNCA** use `any` no TypeScript.
- ❌ **NUNCA** faça `fetch`/`axios` direto dentro de componentes React — use a camada `services` + TanStack Query quando houver persistência na API.
- ❌ **NUNCA** inclua propagandas, anúncios ou menções a "sem anúncios".
