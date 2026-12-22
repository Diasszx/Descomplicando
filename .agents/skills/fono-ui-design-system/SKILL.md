---
name: "fono-ui-design-system"
description: "Guia canônico da Identidade Visual e Design System oficial da FonoGames (Web e Mobile Flutter). Define tokens semânticos (CSS variables, Tailwind e Flutter ThemeExtension), proíbe cores hardcodadas no JSX/Dart, padroniza superfícies (Azul-Gelo Neutro, Branco Puro, Azul Principal #004C94, Azul Claro #3C93FA, Verde Destaque #45f55e e Escuro #2D3F54), shell (Topbar + Sidebar / Bottom Navigation), Banner de Energia, botões 3D táteis e GameCard."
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
* **Sensação Geral:** Visual moderno, energético, limpo e confiável para saúde e educação fonoaudiológica — combinando fundo **Azul-Gelo Neutro Suave (`#edf3fa`)**, superfícies **Branco Puro (`#ffffff`)**, estrutura de navegação (Topbar + Sidebar) em **Azul Principal (`#004C94`)** com **Azul Claro (`#3C93FA`)**, textos em **Azul Ardósia Escuro (`#2D3F54`)** e acentos vibrantes em **Verde Destaque (`#45f55e`)**.
* **Bordas e Formas:** Cantos arredondados generosos (`24px` / `rounded-3xl` para banners hero e cards de jogos, `16px` / `rounded-2xl` para cards clínicos e containers principais, `12px` / `rounded-xl` para botões, inputs e pílulas, `rounded-full` para badges e avatares).
* **Acessibilidade Inegociável:** Conformidade estrita com **WCAG AA** (contraste mínimo 4.5:1 para texto normal, anéis de foco visíveis em Azul Claro `#3C93FA`, alvos de toque mínimos `48x48dp` no mobile, navegação integral por teclado na web e respeito a `prefers-reduced-motion` / `MediaQuery.disableAnimations`).
* **Plataforma 100% Livre de Anúncios (Zero Ads):** É PROIBIDO exibir anúncios ou textos mencionando "sem anúncios" / "no ads". O valor foca exclusivamente em benefícios clínicos e terapêuticos.

---

## 2. Paleta Oficial em Tokens Semânticos (Light Mode)

| Papel Visual | Referência de Cor | Variável HSL (`apps/web/src/index.css`) | Classe Tailwind | Token Flutter (`app_theme.dart`) | Onde Usar |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Fundo Geral (Canvas)** | Azul-Gelo Neutro Suave (`#edf3fa`) | `--background: 212 52% 96%` | `bg-background` | `FonoColors.background` | Plano de fundo principal suave da aplicação |
| **Superfície Interna** | Azul-Gelo (`#eff5fc`) | `--background: 212 52% 96%` | `bg-background` | `FonoColors.background` | Sub-blocos internos dentro de cards, inputs e `outline` |
| **Containers & Cards** | Branco Puro (`#ffffff`) | `--card: 0 0% 100%` | `bg-card` | `FonoColors.card` (`colorScheme.surfaceContainerLowest`) | Cards, painéis e modais |
| **Prontuários & Clínico** | Branco Puro (`#ffffff`) | `--card-patient: 0 0% 100%` | `bg-card-patient` | `FonoColors.card` | Cards de pacientes e formulários |
| **Principal** | Azul Principal (`#004C94`) | `--primary: 209 100% 29%` | `bg-primary`, `text-primary` | `colorScheme.primary` | Botões primários, item ativo e base de gradientes |
| **Hover / 3D Principal** | Azul Escuro (`#003970`) | `--primary-hover: 209 100% 22%` | `hover:bg-primary-hover` | `fonoExt.primaryHover` | Hover e borda inferior 3D de botões primários |
| **Destaque** | Verde Destaque (`#45f55e`) | `--highlight: 129 90% 62%` | `bg-highlight`, `text-highlight` | `fonoExt.highlight` | Acentos de energia, indicadores ativos, CTAs de destaque |
| **Destaque Texto** | Azul Ardósia Escuro (`#2D3F54`) | `--highlight-foreground: 212 30% 25%` | `text-highlight-foreground` | `fonoExt.highlightForeground` | Texto sobre `highlight` (contraste AAA) |
| **Claro** | Azul Claro (`#3C93FA`) | `--brand-light: 213 95% 61%` | `bg-brand-light`, `text-brand-light` | `fonoExt.brandLight` (`colorScheme.secondary`) | Anéis de foco, fim do degradê hero, avatares e acentos |
| **Escuro (Textos & Banner)** | Azul Ardósia Escuro (`#2D3F54`) | `--foreground: 212 30% 25%` | `text-foreground`, `bg-surface-dark` | `colorScheme.onSurface` | Títulos internos, textos principais e banners sobre o degradê |
| **Texto Secundário** | Ardósia Suave (`#5e7187`) | `--muted-foreground: 213 18% 45%` | `text-muted-foreground` | `colorScheme.onSurfaceVariant` | Subtítulos, metadados e rótulos auxiliares |
| **Bordas & Inputs** | Mineral Frio (`#d5e0ec`) | `--border: 213 30% 87%` | `border-border` | `colorScheme.outline` | Bordas de cards, inputs e divisores |
| **Topbar / Sidebar** | Azul Principal (`#004C94`) | `--topbar-bg / --sidebar-bg: 209 100% 29%` | `bg-topbar`, `bg-sidebar` | `colorScheme.primary` | Barras superior e lateral sólidas em destaque |
| **Topbar / Sidebar Texto** | Branco Puro (`#ffffff`) | `--topbar-foreground / --sidebar-foreground: 0 0% 100%` | `text-topbar-foreground`, `text-sidebar-foreground` | `colorScheme.onPrimary` | Texto e ícones sobre Topbar/Sidebar |
| **Status Fácil / Positivo** | Verde Clínico (`#1cb533`) | `--status-easy: 129 78% 40%` | `text-status-easy`, `border-status-easy` | `fonoExt.statusEasy` | Nível fácil, sucesso e borda 3D do botão `highlight` |
| **Status Médio** | Âmbar (`#b27c34`) | `--status-medium: 38 55% 45%` | `text-status-medium` | `fonoExt.statusMedium` | Nível médio / atenção |
| **Status Difícil / Erro** | Vermelho (`#ef4444`) | `--destructive: 0 84.2% 60.2%` | `bg-destructive`, `text-destructive` | `colorScheme.error` | Erros de validação e ações destrutivas |

### Arquitetura de Shell & Banner de Energia
- **Fundo Geral (`bg-background`)**: Azul-Gelo Neutro Suave (`#edf3fa`), dando respiro visual e destacando os cards brancos (`#ffffff`) com bordas minerais (`#d5e0ec`) e sombras sutis.
- **Topbar (`AppTopbar` na Web / `AppBar` no Flutter)**: Barra superior sólida em **Azul Principal (`#004C94`)** com borda inferior `#003970`, texto branco `#ffffff` e filete luminoso em degradê (`primary → brand-light → highlight`).
- **Sidebar (Web) / NavigationBar (Mobile)**:
  - Web: Sidebar sólida em **Azul Principal (`#004C94`)** com borda direita `#003970`, item ativo em `#003970` com anel sutil `brand-light` e barra vertical em Verde Destaque (`#45f55e`).
  - Mobile: `NavigationBar` clara (`#ffffff`) com borda superior `#d5e0ec`, indicador ativo suave em Azul Claro (`#e6f1fe`) e ícone/rótulo selecionado em Azul Principal (`#004C94`).
- **Banner de Energia (Hero)**: Container `rounded-3xl` (`24px`) em degradê `primary → brand-light` (ou `surface-dark → primary → brand-light` no carrossel de jogos), halos sutis e CTA tátil em Verde Destaque (`#45f55e`).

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
