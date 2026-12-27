---
name: "fono-ui-design-system"
description: "Guia canônico da Identidade Visual e Design System oficial da plataforma Tera (Web e Mobile Flutter), no estilo Clínico-Moderno High-End. Define tokens semânticos (CSS variables, Tailwind e Flutter ThemeExtension), proíbe cores hardcodadas no JSX/Dart, padroniza a paleta azul petróleo (#0A4054, #083A4F, #0D698B), fundo #F4F7F9, cards brancos (#FFFFFF) e cards de paciente Dark High-End (#0A3D52)."
compatibility: "React 18+, TypeScript, Tailwind CSS, shadcn/ui, Radix UI, Lucide Icons, Flutter 3+, Material 3"
metadata:
  author: "fono-frontend-specialist"
  version: "5.0.0"
---

# FonoGames Design System & Identidade Visual

Este documento é a especificação canônica do **Design System** da **FonoGames** (Web e Mobile Flutter). Todos os componentes visuais, telas e fluxos devem seguir rigorosamente estas diretrizes.

---

## 1. Princípios de Engenharia de UI & Guardrails de Design

> [!IMPORTANT]
> **REGRA DE OURO — ZERO CORES HARDCODADAS EM COMPONENTES:**
> - **Web (`apps/web`)**: É expressamente **PROIBIDO** utilizar valores hexadecimais literais (`#edf3fa`, `#004C94`, etc.), códigos RGB soltos ou classes arbitrárias (`bg-[#...]`) em arquivos JSX/TSX. Todo componente DEVE consumir exclusivamente os **tokens semânticos** declarados em `apps/web/src/index.css` e mapeados no `tailwind.config.js`.
> - **Mobile (`apps/mobile`)**: É expressamente **PROIBIDO** espalhar `Color(0xFF...)` nos widgets de feature. Toda tela/componente DEVE consumir exclusivamente `Theme.of(context).colorScheme` e `Theme.of(context).extension<FonoThemeExtension>()!` definidos em `apps/mobile/lib/core/theme/app_theme.dart`.

* **Consistência Semântica:** Web (`index.css`), contrato compartilhado (`packages/shared/src/theme/design-tokens.ts`) e Mobile (`app_theme.dart`) espelham exatamente a mesma paleta oficial.
* **Sensação Geral:** Estilo **Clínico-Moderno High-End** da plataforma **Tera** (`terapia • vínculo • cuidado`) — combinando **Topbar e Sidebar em Azul Petróleo Profundo (`#0A4054` → `#083A4F`)**, **Hero Banner em gradiente `#0D698B` → ciano**, **fundo principal `#F4F7F9`**, **cards claros `#FFFFFF`**, **cards de paciente Dark High-End (`#0A3D52`)** e **botões primários brancos (`#FFFFFF`) dentro de áreas escuras**. Ícones sempre em SVG limpo (Lucide), zero emojis na interface.
* **Bordas e Formas:** Cantos arredondados generosos (`24px` / `rounded-3xl` para banners hero e cards de jogos, `16px` / `rounded-2xl` para cards clínicos e containers principais, `12px` / `rounded-xl` para botões, inputs e pílulas, `rounded-full` para badges e avatares).
* **Acessibilidade Inegociável:** Conformidade estrita com **WCAG AA** (contraste mínimo 4.5:1 para texto normal, anéis de foco visíveis em Azul Claro `#3C93FA`, alvos de toque mínimos `48x48dp` no mobile, navegação integral por teclado na web e respeito a `prefers-reduced-motion` / `MediaQuery.disableAnimations`).
* **Plataforma 100% Livre de Anúncios (Zero Ads):** É PROIBIDO exibir anúncios ou textos mencionando "sem anúncios" / "no ads". O valor foca exclusivamente em benefícios clínicos e terapêuticos.

---

## 2. Paleta Oficial em Tokens Semânticos (Light Mode)

| Papel Visual | Referência de Cor | Variável HSL (`apps/web/src/index.css`) | Classe Tailwind | Token Flutter (`app_theme.dart`) | Onde Usar |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Fundo Geral (Canvas)** | Cinza-Azulado Claro (`#F4F7F9`) | `--background: 204 26% 97%` | `bg-background` | `FonoColors.background` | Plano de fundo principal da aplicação |
| **Superfície Interna** | Cinza-Azulado Claro (`#F4F7F9`) | `--background: 204 26% 97%` | `bg-background` | `FonoColors.background` | Sub-blocos internos dentro de cards claros e inputs |
| **Containers & Cards** | Branco Puro (`#FFFFFF`) | `--card: 0 0% 100%` | `bg-card` | `FonoColors.card` (`colorScheme.surfaceContainerLowest`) | Cards claros, painéis e modais |
| **Cards de Paciente (Dark)** | Azul Petróleo Escuro (`#0A3D52`) | `--patient-dark: 197 78% 18%` | `bg-patient-dark` | `FonoColors.surfaceDark` | Cards Dark High-End com texto branco e borda translúcida |
| **Botão Claro em Área Escura** | Branco (`#FFFFFF`) / Texto `#0A3D52` | `--cta-light / --cta-light-foreground / --cta-light-icon` | `bg-cta-light`, `text-cta-light-foreground` | `colorScheme.surface` | Botão principal no Hero Banner e base dos cards escuros |
| **Principal** | Azul Petróleo (`#0D698B`) | `--primary: 196 83% 30%` | `bg-primary`, `text-primary` | `colorScheme.primary` | Botões primários, base do Hero e acentos |
| **Hover / 3D Principal** | Azul Petróleo Escuro (`#09516C`) | `--primary-hover: 196 85% 23%` | `hover:bg-primary-hover` | `fonoExt.primaryHover` | Hover e borda inferior de botões primários |
| **Destaque** | Ciano Luminoso (`#1ECAE8`) | `--highlight: 188 84% 52%` | `bg-highlight`, `text-highlight` | `fonoExt.highlight` | Indicadores ativos, ícones em destaque e seleção |
| **Destaque Texto** | Azul Petróleo Escuro (`#0A3D52`) | `--highlight-foreground: 197 78% 18%` | `text-highlight-foreground` | `fonoExt.highlightForeground` | Texto sobre `highlight` com alto contraste |
| **Claro** | Ciano Petróleo (`#16A5CA`) | `--brand-light: 192 80% 44%` | `bg-brand-light`, `text-brand-light` | `fonoExt.brandLight` (`colorScheme.secondary`) | Anéis de foco, fim do degradê hero e logo Tera |
| **Escuro (Textos)** | Azul Petróleo Escuro (`#0A3D52`) | `--foreground: 197 78% 18%` | `text-foreground`, `bg-surface-dark` | `colorScheme.onSurface` | Títulos e textos principais sobre fundo claro |
| **Texto Secundário** | Petróleo Suave (`#537282`) | `--muted-foreground: 198 22% 42%` | `text-muted-foreground` | `colorScheme.onSurfaceVariant` | Subtítulos, metadados e rótulos auxiliares |
| **Bordas & Inputs** | Cinza-Azulado (`#D2DFE6`) | `--border: 202 25% 86%` | `border-border` | `colorScheme.outline` | Bordas de cards claros, inputs e divisores |
| **Topbar / Sidebar** | Petróleo Profundo (`#0A4054` → `#083A4F`) | `--topbar-bg / --sidebar-bg / --surface-dark-end` | `bg-tera-shell` | `colorScheme.primary` | Barras superior e lateral com gradiente sutil |
| **Topbar / Sidebar Texto** | Branco Puro (`#FFFFFF`) | `--topbar-foreground / --sidebar-foreground: 0 0% 100%` | `text-topbar-foreground`, `text-sidebar-foreground` | `colorScheme.onPrimary` | Texto e ícones sobre Topbar/Sidebar |
| **Status Fácil / Positivo** | Verde Clínico (`#1cb533`) | `--status-easy: 129 78% 40%` | `text-status-easy`, `border-status-easy` | `fonoExt.statusEasy` | Nível fácil, sucesso e borda 3D do botão `highlight` |
| **Status Médio** | Âmbar (`#b27c34`) | `--status-medium: 38 55% 45%` | `text-status-medium` | `fonoExt.statusMedium` | Nível médio / atenção |
| **Status Difícil / Erro** | Vermelho (`#ef4444`) | `--destructive: 0 84.2% 60.2%` | `bg-destructive`, `text-destructive` | `colorScheme.error` | Erros de validação e ações destrutivas |
| **Quente Coral / Terracota** | Coral Suave (`#E86F52`) | `--warm-coral` / `--warm-coral-strong` | `bg-warm-coral`, `bg-warm-coral-strong`, `text-warm-coral` | `warm.coral` | Selo *Exercício*, indicador de notificações e detalhes da ilustração |
| **Quente Âmbar Dourado** | Âmbar Dourado (`#F2A93B`) | `--warm-amber` / `--warm-amber-subtle` | `bg-warm-amber`, `text-warm-amber`, `bg-warm-amber-subtle` | `warm.amber` | Badges *Ativo*/*Selecionado*, contadores da sidebar e detalhes da ilustração |
| **Quente Pêssego Claro** | Pêssego Claro (`#FDF0E8`) | `--warm-peach` / `--warm-peach-border` | `bg-warm-peach`, `border-warm-peach-border`, `text-warm-peach-foreground` | `warm.peach` | Tags de habilidades trabalhadas e badges suaves |

### Arquitetura de Shell & Hero Banner (Tera)
- **Fundo Geral (`bg-background`)**: Cinza-Azulado muito claro (`#F4F7F9`) em Light Mode e Petróleo Profundo em Dark Mode.
- **Topbar (`AppTopbar`)**: Barra fixa com `bg-tera-shell` (`#0A4054` → `#083A4F`), logo `Tera` (`terapia • vínculo • cuidado`), pílula institucional, toggle Light/Dark, busca, notificações com indicador e menu de perfil.
- **Sidebar (Web)**: `bg-tera-shell`, item ativo com fundo translúcido e borda clara arredondada, badge numérico em *Pacientes* e rodapé discreto `Tera v1.0`.
- **Hero Banner (`.bg-tera-hero`)**: Container `rounded-[20px]` com gradiente `#0D698B` → ciano, tag branca superior, badges translúcidos de métricas reais, ilustração SVG sutil e CTA branco (`bg-cta-light text-cta-light-foreground`).
- **Cards de Pacientes (Dark High-End)**: `bg-patient-dark` (`#0A3D52`), borda sutil translúcida, texto branco, ações circulares discretas e botão branco `Selecionar paciente`.

---

## 3. Sensação Tátil ("Juice" de UI) & Micro-interações Gamificadas

A interface da FonoGames combina **clareza clínica** com **resposta tátil gamificada**:

* **Botões 3D Táteis (`Button variant="gamified"` na Web / `FonoGamifiedButton` no Flutter):**
  * Utilizar em CTAs primários, ações de início de jogo/sessão e botões de destaque.
  * Estilo primário: fundo `Azul Principal (#004C94)`, texto branco, borda inferior `4px` em `Azul Escuro (#003970)` com deslocamento físico ao pressionar (`translateY(+2px)` e borda `2px`).
  * Estilo energia (sobre fundo escuro/hero): fundo `Verde Destaque (#45f55e)`, texto `#2D3F54`, borda inferior `4px` em `Status Easy (#1cb533)`.
* **Entrada em Cascata (Stagger):** Listas de cards entram em cascata suave (`50ms` por item), desativada automaticamente com `prefers-reduced-motion` / `MediaQuery.disableAnimations`.
* **Contadores Animados & Barras de Progresso:** Métricas com `AnimatedCounter` e barras de evolução com `AnimatedProgressBar` (shimmer sutil usando tokens semânticos).
* **Cards de Jogos (`GameCard`):** Contorno `rounded-3xl` (`24px`), borda neutra `#d5e0ec` com elevação suave no hover e botão de Play expansível (Web) ou toque amplo `>= 48dp` (Mobile), utilizando os 5 temas temáticos (`rose`, `emerald`, `purple`, `blue`, `amber`).
* **Feedback Rico:** Toasts (`sonner` na Web / `SnackBar` estilizado no Flutter) com tokens semânticos e estados obrigatórios de **Loading** (`Skeleton`), **Empty** e **Error** (com ação de retry).

---

## 4. Mapeamento Mobile Flutter (`apps/mobile`)

Toda a identidade visual no app Flutter vive em `apps/mobile/lib/core/theme/app_theme.dart`:
- **`FonoColors`**: única classe autorizada a declarar `Color(0xFF...)`, espelhando exatamente `packages/shared/src/theme/design-tokens.ts` e `apps/web/src/index.css`.
- **`FonoThemeExtension`** (`ThemeExtension<FonoThemeExtension>`): expõe `primaryHover`, `highlight`, `highlightHover`, `highlightSubtle`, `highlightForeground`, `brandLight`, `brandLightSubtle`, `topbarBg`, `topbarForeground`, `topbarMuted`, `topbarBorder`, `statusEasy`, `statusMedium`, `statusHard` e os 5 pares de cores de jogos.
- **`FonoTheme.light()`**: configura `ColorScheme.light`, `scaffoldBackgroundColor` (`#edf3fa`), `AppBarTheme` (`#2D3F54`), `CardThemeData` (`#ffffff`, borda `#d5e0ec`, raio `20-24px`), `NavigationBarThemeData`, `InputDecorationTheme` (borda `#d5e0ec`, foco `#3C93FA`, fundo `#ffffff`), `ElevatedButtonThemeData`, `OutlinedButtonThemeData`, `TextButtonThemeData` e `ChipThemeData`.
- **Widgets compartilhados (`apps/mobile/lib/core/widgets/`)**:
  - `FonoGamifiedButton`: botão tátil 3D (`>= 48dp` de altura, borda inferior `4px`, resposta tátil respeitando `MediaQuery.disableAnimations`).
  - `FonoEnergyBanner`: banner hero em degradê `primary → brandLight` com pílula de status e acento `highlight`.

---

## 5. Checklist de Validação do Design System

- [ ] **ZERO HARDCODED COLORS EM COMPONENTES:** Nenhuma classe `bg-[#...]` no TSX e nenhum `Color(0xFF...)` fora de `apps/mobile/lib/core/theme/app_theme.dart`.
- [ ] **HIERARQUIA DE SUPERFÍCIES:**
  - Fundo geral: `bg-background` / `FonoColors.background` (Azul-Gelo Neutro Suave `#edf3fa`).
  - Cards, painéis e prontuários: `bg-card` / `FonoColors.card` (Branco Puro `#ffffff`) com `border-border` (`#d5e0ec`).
  - Topbar e Sidebar: `bg-topbar` / `bg-sidebar` (Azul Principal `#004C94`) com borda e item ativo `#003970`, texto `#ffffff` e barra vertical de seleção em Verde Destaque (`#45f55e`).
- [ ] **TIPOGRAFIA & CONTRASTE:** Textos principais em `#2D3F54`, secundários em `#5e7187`, contraste mínimo WCAG AA em todos os botões e badges.
- [ ] **INTERAÇÕES & TATO:** Botões primários com `#004C94` / hover `#003970`; CTAs principais com variante 3D tátil (`gamified` / `FonoGamifiedButton`).
- [ ] **ACESSIBILIDADE & REDUCED MOTION:** Alvos de toque `>= 48dp`, `Semantics`/`aria-*`, foco visível em `#3C93FA` e respeito a `prefers-reduced-motion` / `disableAnimations`.
- [ ] **SEM ANÚNCIOS:** Nenhum texto ou botão mencionando "no ads" ou "sem anúncios".
