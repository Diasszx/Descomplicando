import { useNavigate } from 'react-router-dom';
import { ArrowRight, Gamepad2, Mic, RotateCcw } from 'lucide-react';
import type { GameThemeVariant } from '@fono/shared';
import { GameCard, type GameCategoryTheme } from '@/components/ui/game-card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert } from '@/components/ui/alert';
import { resolveGameMediaUrl } from '@/lib/media-url';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { ActivePatientBanner } from '@/features/patients/components/active-patient-banner';
import { useGamesCatalog } from '../hooks/use-games-catalog';
import { GamesAppShell } from '../components/games-app-shell';
import { GamesFeaturedBanner } from '../components/games-featured-banner';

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
    <GamesAppShell
      {...(userRole === 'PACIENTE'
        ? {
            pageTitle: 'Minhas Atividades',
            pageSubtitle: 'Escolha uma atividade liberada pelo seu fonoaudiólogo para começar.',
          }
        : {})}
    >
      <div className="space-y-6">
        <GamesFeaturedBanner
          games={games}
          onlyAvailableGames={userRole === 'PACIENTE'}
          onPlayGame={(slug) => navigate(`/jogos/${slug}`)}
        />

        <ActivePatientBanner showSelectorWhenEmpty />

        {/* Seção Área da Voz — Exercícios Clínicos */}
        <section
          aria-label="Exercícios da Área da Voz"
          className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-4 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-patient-dark text-highlight shadow-sm">
              <Mic className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-1">
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-primary">
                Área da Voz • Exercício Clínico
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-foreground">
                Tempo Máximo de Fonação (TMF)
              </h2>
              <p className="text-xs text-muted-foreground max-w-2xl">
                {userRole === 'PACIENTE'
                  ? 'Execute o exercício prescrito pelo seu terapeuta com cronômetro e gravação de áudio.'
                  : 'Configure letra alvo, repetições, faixa mínima/máxima e descanso vocal, ou prescreva para o paciente gravar no aplicativo.'}
              </p>
            </div>
          </div>

          <Button
            type="button"
            onClick={() => navigate('/exercicios/tempo-maximo-fonacao')}
            className="h-10 shrink-0 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground px-4 text-xs font-bold inline-flex items-center gap-2 self-start sm:self-center"
          >
            <span>{userRole === 'PACIENTE' ? 'Abrir exercício' : 'Configurar / Executar'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </section>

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
            {games.map((game, index) => (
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
                style={{ animationDelay: `${index * 50}ms` }}
                className="animate-stagger-in"
                onPlay={() => navigate(`/jogos/${game.slug}`)}
              />
            ))}
          </section>
        )}
      </div>
    </GamesAppShell>
  );
}
