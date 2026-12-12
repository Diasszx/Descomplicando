---
name: "fono-ui-design-system"
description: "Guia canônico da Identidade Visual e Design System oficial da FonoGames. Define tokens semânticos (CSS variables e Tailwind), proíbe cores hardcodadas no JSX, padroniza superfícies (Branco Gelo, Bege Linho e Verde Sálvia), sidebar, layout dashboard e o componente GameCard."
compatibility: "React 18+, TypeScript, Tailwind CSS, shadcn/ui, Radix UI, Lucide Icons"
metadata:
  author: "fono-frontend-specialist"
  version: "4.0.0"
---

# FonoGames Design System & Identidade Visual

Este documento é a especificação canônica do **Design System** da **FonoGames** (Web e Mobile). Todos os componentes visuais, telas e fluxos devem seguir rigorosamente estas diretrizes.

---

## 1. Princípios de Engenharia de UI & Guardrails de Design

> [!IMPORTANT]
> **REGRA DE OURO — ZERO CORES HARDCODADAS NO JSX:**
> É expressamente **PROIBIDO** utilizar valores hexadecimais literais (`#F8FAFC`, `#527357`, etc.), códigos RGB soltos ou classes utilitárias arbitrárias (`bg-[#...]`) nos arquivos de código JSX/TSX.
> Todo componente DEVE consumir exclusivamente os **tokens semânticos** declarados em `src/index.css` e mapeados no `tailwind.config.js`.

* **Consistência Semântica:** A interface responde a temas e ajustes globais centralizados em CSS variables HSL.
* **Sensação Geral:** Visual clean, acolhedor, sereno e profissional para saúde e educação fonoaudiológica, priorizando conforto visual (tons de branco gelo, bege linho e verdes calmantes).
* **Bordas e Formas:** Cantos arredondados suaves (`rounded-2xl` para cards e containers principais, `rounded-xl` para banners internos e pílulas, `rounded-full` para botões circulares e tags).
* **Acessibilidade Inegociável:** Conformidade estrita com **WCAG AA** (contraste mínimo de 4.5:1 para texto normal, anéis de foco visíveis `focus-visible:ring-2 focus-visible:ring-ring` e navegação integral por teclado `Tab`, `Enter`, `Space`).
* **Plataforma 100% Livre de Anúncios (Zero Ads):** A plataforma não possui publicidade. É PROIBIDO criar componentes ou textos com "sem anúncios" / "no ads". O valor foca estritamente em recursos clínicos.

---

## 2. Paleta Oficial em Tokens Semânticos

Todos os valores são declarados como HSL em `apps/web/src/index.css` e expostos como classes utilitárias no `tailwind.config.js`:

| Papel Visual | Referência de Cor | Variável HSL (`index.css`) | Classe Tailwind | Onde Usar |
| :--- | :--- | :--- | :--- | :--- |
| **Fundo Geral** | Branco Puro (`#ffffff`) | `--background: 0 0% 100%` | `bg-background` | Fundo geral da página e workspace |
| **Containers & Painéis** | Cinza-Gelo Suave (`#f8fafc`) | `--card: 210 20% 98%` | `bg-card` | Containers secundários, métricas e painéis |
| **Prontuários & Clínico**| Branco Puro (`#ffffff`) | `--card-patient: 0 0% 100%` | `bg-card-patient` | Cards de prontuários e pacientes |
| **Ações Principais** | Azul Petróleo / Ardósia (`#335c67`) | `--primary: 193 34% 30%` | `bg-primary`, `text-primary` | Botões primários, ícones de destaque |
| **Hover & Foco Ativo** | Azul Petróleo Escuro (`#223e46`)| `--primary-hover: 193 38% 22%`| `hover:bg-primary-hover` | Hover de botões primários e itens ativos |
| **Textos & Títulos** | Preto Grafite (`#1d232a`) | `--foreground: 220 20% 14%` | `text-foreground` | Títulos e textos com alto contraste |
| **Destaque Secundário** | Ardósia Suave (`#64748b`) | `--muted-foreground: 215 16% 47%` | `text-muted-foreground` | Subtítulos, metadados e tags |
| **Bordas & Divisórias** | Mineral Neutro (`#e2e8f0`)| `--border: 220 13% 91%` | `border-border` | Bordas e divisores sutis |
| **Sidebar Base** | Azul Petróleo Profundo (`#1a3d46`)| `--sidebar-bg: 193 48% 20%` | `bg-sidebar` | Menu lateral em Azul Petróleo |
| **Sidebar Texto** | Branco / Gelo (`#f8fafc`) | `--sidebar-foreground: 210 20% 98%`| `text-sidebar-foreground` | Rótulos e itens do menu |
| **Sidebar Subtítulo**| Azul Petróleo Claro (`#a3c2cb`) | `--sidebar-muted: 193 25% 72%` | `text-sidebar-muted` | Subtítulos e metadados na sidebar |
| **Sidebar Ativa** | Azul Petróleo Brilhante (`#215764`)| `--sidebar-active-bg: 193 60% 32%` | `bg-sidebar-active` | Pílula do item ativo |

---

## 3. Sensação Tátil ("Juice" de UI) & Micro-interações Gamificadas

A interface da FonoGames combina **conforto visual clínico** com **resposta tátil gamificada** (inspirada em experiências como Duolingo e Afinando o Cérebro), garantindo que cada ação transmita feedback imediato sem poluição visual:

* **Botões 3D Táteis (`Button variant="gamified"`):**
  * Utilizar em CTAs primários, ações de início de jogo/sessão e botões de destaque.
  * Estilo canônico: `bg-primary text-primary-foreground border-b-4 border-primary-hover` com resposta física ao clique `active:translate-y-[2px] active:border-b-2`.
* **Entrada em Cascata (Stagger):**
  * Ao montar o painel ou alternar abas, listas de cards (KPIs, pacientes e `GameCard`) entram em cascata suave com classe `animate-stagger-in` (`opacity: 0 → 1`, `translateY: 12px → 0`) e atraso incremental de `50ms` por item (`animationDelay: ${index * 50}ms`).
* **Contadores Animados (`AnimatedCounter`):**
  * Métricas numéricas de resumo (KPIs) devem animar suavemente de `0` até o valor final na montagem (`easeOutCubic`), reforçando dinamismo.
* **Barras de Progresso com Vida (`AnimatedProgressBar`):**
  * Barras de evolução terapêutica devem preencher suavemente a partir de `0%` na montagem e exibir um brilho sutil (`animate-progress-shimmer`) correndo sobre a barra preenchida, utilizando exclusivamente tokens semânticos.
* **Hover em Cards de Jogos e Níveis (Foco no Botão de Ação):**
  * **Evitar** borda colorida ao redor do card no hover (`hover:border-primary/...`); manter a borda neutra `border-border` com elevação e sombra suaves (`hover:-translate-y-1.5 hover:shadow-md`).
  * Usar `group` no card para **expandir o botão de ação no hover**:
    * No `GameCard`: o botão circular de Play (`w-9`) expande fluidamente para pílula com o rótulo **"Jogar"** (`group-hover:w-24`).
    * Nos cards de seleção de nível (`LevelSelector`): o botão **"Iniciar Nível X"** expande suavemente (`group-hover:scale-[1.03]`, sombra e leve avanço no ícone de Play).
* **Sincronização de Som de Conclusão:**
  * O som de fase concluída (`playLevelComplete`) deve tocar **somente quando a tela de resumo/vitória (`GameSummaryCard` / `completedSummary`) for carregada e exibida**, com controle de idempotência por `summary.id` para não tocar duas vezes.
* **Toasts Ricos (`sonner`), Confete (`canvas-confetti`) & Modal de Vitória:**
  * Feedbacks de ações e troca de contexto devem usar `toast.success` / `toast.info` / `toast.error` do `sonner` (com ícone, tokens semânticos e barra de tempo animada na base), evitando banners estáticos soltos no layout.
  * Conclusões de fase/meta disparam `triggerCelebrationConfetti()` e exibem o **Modal de Vitória** (`role="dialog" aria-modal="true"`) com estrelas aparecendo uma por uma (`animate-star-pop`), pílula de `+XP` animado e botão 3D `"Continuar"` (`variant="gamified"`).
* **Respeito Obrigatório a `prefers-reduced-motion`:**
  * Todas as micro-interações (stagger, count-up e shimmer) devem ser reduzidas ou desativadas automaticamente quando o usuário tiver `prefers-reduced-motion: reduce` ativo no sistema operacional.

---

## 4. Checklist de Validação do Design System

- [ ] **ZERO HARDCODED COLORS NO JSX:** Nenhuma classe `bg-[#...]` ou hexadecimais no TSX. Somente tokens como `bg-background`, `bg-card`, `bg-card-patient`, `bg-primary`, `text-foreground`, `border-border`.
- [ ] **HIERARQUIA DE SUPERFÍCIES:**
  - Fundo geral: `bg-background` (Branco gelo).
  - Painéis, sidebar e métricas: `bg-card` (Bege linho).
  - Prontuários e fichas clínicas: `bg-card-patient` (Branco puro) com `border-border`.
- [ ] **TIPOGRAFIA:** Textos principais com `text-foreground` (Musgo suave), sem preto puro.
- [ ] **INTERAÇÕES & HOVER:** Botões primários com `bg-primary` e `hover:bg-primary-hover`; CTAs principais e ações de jogo com variante tátil 3D (`gamified`).
- [ ] **MICRO-INTERAÇÕES & ACESSIBILIDADE:** Cards com entrada em cascata (`animate-stagger-in`), KPIs com `AnimatedCounter`, barras de evolução com `AnimatedProgressBar` e suporte a `prefers-reduced-motion`.
- [ ] **SEM ANÚNCIOS:** Nenhum texto ou botão de "no ads" ou "sem anúncios".
