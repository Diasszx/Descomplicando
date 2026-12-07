import { Link, useNavigate } from 'react-router-dom';
import { Gamepad2, History, RotateCcw } from 'lucide-react';
import type { GameThemeVariant } from '@fono/shared';
import { GameCard, type GameCategoryTheme } from '@/components/ui/game-card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert } from '@/components/ui/alert';
import { resolveGameMediaUrl } from '@/lib/media-url';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { ActivePatientBanner } from '@/features/patients/components/active-patient-banner';
import { useGamesCatalog } from '../hooks/use-games-catalog';

const THEME_MAP: Record<GameThemeVariant, GameCategoryTheme> = {
  ROSE: 'rose',
  EMERALD: 'emerald',
  PURPLE: 'purple',
  BLUE: 'blue',
  AMBER: 'amber',
};

export function GamesCatalogPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const userRole = session?.user.role;
  const catalogQuery = useGamesCatalog();

  const games = catalogQuery.data?.items ?? [];

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Gamepad2 className="h-4 w-4" aria-hidden="true" />
            Catálogo FonoGames
          </div>
          <h1 className="text-2xl font-bold text-foreground">
            {userRole === 'PACIENTE' ? 'Minhas Atividades' : 'Catálogo de Jogos Terapêuticos'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {userRole === 'PACIENTE'
              ? 'Escolha uma atividade liberada pelo seu fonoaudiólogo para começar.'
              : 'Selecione um jogo para executar no perfil atual ou no atendimento presencial.'}
          </p>
        </div>

        <Link
          to="/jogos/historico"
          className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-card focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <History className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Histórico de sessões
        </Link>
      </header>

      <ActivePatientBanner showSelectorWhenEmpty />

      {catalogQuery.isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      ) : catalogQuery.isError ? (
        <Alert variant="destructive">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm">
              Não foi possível carregar o catálogo de jogos neste momento.
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void catalogQuery.refetch()}
            >
              <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Tentar novamente
            </Button>
          </div>
        </Alert>
      ) : games.length === 0 ? (
        <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-10 text-center">
          <Gamepad2 className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-lg font-bold text-foreground">Nenhum jogo disponível no momento</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            {userRole === 'PACIENTE'
              ? 'Seu fonoaudiólogo ainda não liberou jogos no seu plano terapêutico ativo. Assim que um jogo for prescrito, ele aparecerá aqui.'
              : 'Ainda não há jogos ativos cadastrados no catálogo da plataforma.'}
          </p>
        </section>
      ) : (
        <section
          aria-label="Lista de jogos disponíveis"
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {games.map((game) => (
            <GameCard
              key={game.id}
              id={game.id}
              title={game.name}
              category={game.categoryLabel}
              itemsCount={game.levelsCount}
              unitLabel={game.levelsCount === 1 ? 'Nível' : 'Níveis'}
              theme={THEME_MAP[game.theme]}
              {...(game.coverImagePath
                ? { imageUrl: resolveGameMediaUrl(game.coverImagePath) }
                : {})}
              imageAlt={`Capa do jogo ${game.name}`}
              onPlay={() => navigate(`/jogos/${game.slug}`)}
            />
          ))}
        </section>
      )}
    </main>
  );
}
