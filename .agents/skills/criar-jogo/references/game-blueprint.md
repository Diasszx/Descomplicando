# Blueprint Técnico de Jogos — FonoGames

Referência técnica usada pela skill `/criar-jogo` para padronizar contratos, telemetria e organização de código em `apps/web/src/features/games/`.

---

## 1. Contrato Padrão de Telemetria

Alinhado às tabelas `SESSOES` e `TENTATIVAS_RESULTADOS` descritas em `docs/database/schema.md`:

```ts
import { z } from 'zod';

export const gameOriginSchema = z.enum([
  'CLINICA_PRESENCIAL',
  'CASA_REMOTO',
  'TESTE_PROFISSIONAL_AUTONOMO',
]);

export type GameOrigin = z.infer<typeof gameOriginSchema>;

export const gameMechanicSchema = z.enum([
  'MEMORIA',
  'ASSOCIACAO',
  'SEQUENCIA',
  'DISCRIMINACAO_AUDITIVA',
  'ARTICULACAO',
]);

export type GameMechanic = z.infer<typeof gameMechanicSchema>;

export const gameTelemetryResultSchema = z.object({
  gameSlug: z.string().min(1),
  nivel: z.number().int().positive(),
  acertos: z.number().int().min(0),
  erros: z.number().int().min(0),
  tempoSegundos: z.number().int().min(0),
  totalTentativas: z.number().int().min(0),
  taxaAcertoPercentual: z.number().min(0).max(100),
  origem: gameOriginSchema.optional(),
  pacienteId: z.string().nullable().optional(),
  completedAt: z.string().datetime(),
});

export type GameTelemetryResult = z.infer<typeof gameTelemetryResultSchema>;
```

### Cálculo da Taxa de Acerto

```ts
export function calculateAccuracyPercent(acertos: number, erros: number): number {
  const total = acertos + erros;
  if (total === 0) return 0;
  return Number(((acertos / total) * 100).toFixed(2));
}
```

---

## 2. Contrato Padrão de Props do Componente Principal

Todo jogo deve aceitar um conjunto previsível de props para funcionar tanto em rota dedicada quanto em modal/drawer do dashboard:

```ts
import type { GameOrigin, GameTelemetryResult } from '../types';

export interface BaseGameProps {
  initialLevel?: number;
  patientName?: string | null;
  patientId?: string | null;
  origin?: GameOrigin;
  onComplete?: (result: GameTelemetryResult) => void;
  onExit?: () => void;
}
```

---

## 3. Estrutura de Configuração de Níveis (`levels.ts`)

Os níveis devem ser puramente declarativos (compatíveis com serialização JSON para futura persistência na coluna `NIVEIS.configuracao` do PostgreSQL):

```ts
export interface GameLevelDefinition<TConfig> {
  nivel: number;
  titulo: string;
  dificuldade: 'Iniciante' | 'Intermediário' | 'Avançado';
  descricao: string;
  configuracao: TConfig;
}
```

---

## 4. Tokens Semânticos de Tema para Jogos (`apps/web/src/index.css`)

Use sempre os temas já definidos no `GameCard` (`GameCategoryTheme`):

| Tema (`theme`) | Gradiente do Banner | Fundo Sutil | Texto Temático |
| :--- | :--- | :--- | :--- |
| `rose` | `from-game-rose-from to-game-rose-to` | `bg-game-rose-subtle` | `text-game-rose-foreground` |
| `emerald` | `from-game-emerald-from to-game-emerald-to` | `bg-game-emerald-subtle` | `text-game-emerald-foreground` |
| `purple` | `from-game-purple-from to-game-purple-to` | `bg-game-purple-subtle` | `text-game-purple-foreground` |
| `blue` | `from-game-blue-from to-game-blue-to` | `bg-game-blue-subtle` | `text-game-blue-foreground` |
| `amber` | `from-game-amber-from to-game-amber-to` | `bg-game-amber-subtle` | `text-game-amber-foreground` |

---

## 5. Checklist de Acessibilidade e UX Infantil/Clínica

- [ ] Todos os elementos interativos são `<button type="button">` ou primitivos acessíveis.
- [ ] Foco visível com `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`.
- [ ] Feedback de acerto/erro anunciado em região `aria-live="polite"`.
- [ ] Suporte a áudio opcional sempre acompanhado de botão de repetir som e alternativa visual (para pacientes com deficiência auditiva ou ambiente silencioso).
- [ ] Nenhum timer punitivo que cause ansiedade (o tempo é medido silenciosamente para telemetria clínica, não como contagem regressiva estressante, salvo se o objetivo terapêutico exigir).
- [ ] Layout responsivo para desktop (consultório) e tablet/mobile (treino em casa).
