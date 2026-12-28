import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gamepad2, RotateCcw, Search, SlidersHorizontal, UserCheck, X } from 'lucide-react';
import type { GameMechanicType, GameThemeVariant } from '@fono/shared';
import { GameCard, type GameCategoryTheme, type GameKindBadge } from '@/components/ui/game-card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert } from '@/components/ui/alert';
import { resolveGameMediaUrl } from '@/lib/media-url';
import { cn } from '@/lib/utils';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useClinicalContext } from '@/features/patients/context/clinical-context';
import { useClinicalPatients } from '@/features/patients/hooks/use-clinical-patients';
import { useGamesCatalog } from '../hooks/use-games-catalog';
import { useGameHistory } from '../hooks/use-game-history';
import { useVoiceTmfHistory } from '@/features/voice-tmf/hooks/use-voice-tmf';
import {
  buildGameCardProgress,
  buildPlaceholderGameProgress,
  buildTmfCardProgress,
} from '../utils/patient-progress';
import { GamesAppShell } from '../components/games-app-shell';
import {
  DEFAULT_FEATURED_GAMES,
  type FeaturedGameSlide,
} from '../components/games-featured-banner';

export type CatalogActivityKind = 'jogo' | 'exercicio';
export type CatalogKindFilter = 'all' | CatalogActivityKind;

export interface CatalogActivityItem {
  id: string;
  kind: CatalogActivityKind;
  kindBadge: GameKindBadge;
  title: string;
  category: string;
  description: string;
  skills: readonly string[];
  theme: GameCategoryTheme;
  imageUrl?: string;
  imageAlt: string;
  itemsCount: number;
  unitLabel?: string;
  footerMeta?: string;
  actionLabel: string;
  route: string;
}

const THEME_MAP: Record<GameThemeVariant, GameCategoryTheme> = {
  ROSE: 'rose',
  EMERALD: 'emerald',
  PURPLE: 'purple',
  BLUE: 'blue',
  AMBER: 'amber',
};

const MECHANIC_SKILL_LABELS: Record<GameMechanicType, string> = {
  ASSOCIACAO: 'Associação Som-Imagem',
  MEMORIA: 'Memória Auditiva',
  SEQUENCIA: 'Sequenciamento Sonoro',
};

const FEATURED_BY_SLUG = new Map<string, FeaturedGameSlide>();
for (const slide of DEFAULT_FEATURED_GAMES) {
  if (slide.slug) {
    FEATURED_BY_SLUG.set(slide.slug, slide);
  }
}

const VOICE_TMF_ACTIVITY: CatalogActivityItem = {
  id: 'voice-tmf-exercise',
  kind: 'exercicio',
  kindBadge: 'Exercício',
  title: 'Tempo Máximo de Fonação (TMF)',
  category: 'Área da Voz',
  description:
    'Avaliação vocal com cronômetro, gravação de áudio e prescrição de letra alvo, repetições e intervalo de descanso.',
  skills: ['Tempo Máximo de Fonação', 'Controle Respiratório', 'Sustentação Vocal'],
  theme: 'blue',
  imageUrl: '/images/games/tempo-maximo-fonacao.jpg',
  imageAlt: 'Capa do exercício Tempo Máximo de Fonação',
  itemsCount: 1,
  footerMeta: 'Avaliação vocal • Áudio',
  actionLabel: 'Iniciar',
  route: '/exercicios/tempo-maximo-fonacao',
};

const KIND_FILTER_OPTIONS: readonly { value: CatalogKindFilter; label: string }[] = [
  { value: 'all', label: 'Ambos' },
  { value: 'jogo', label: 'Jogos' },
  { value: 'exercicio', label: 'Exercícios' },
];

export function normalizeFilterText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function GamesCatalogPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const userRole = session?.user.role;
  const canManagePatients = userRole === 'PROFISSIONAL' || userRole === 'AUTONOMO';

  const { selectedPatient, selectPatient, clearPatient } = useClinicalContext();
  const patientsQuery = useClinicalPatients(canManagePatients);
  const catalogQuery = useGamesCatalog();

  const shouldLoadProgress = userRole === 'PACIENTE' || Boolean(selectedPatient);
  const progressPatientId = canManagePatients ? selectedPatient?.id : undefined;
  const gameHistoryQuery = useGameHistory(progressPatientId, 50, shouldLoadProgress);
  const tmfHistoryQuery = useVoiceTmfHistory(progressPatientId, 50, shouldLoadProgress);

  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<CatalogKindFilter>('all');
  const [selectedSkill, setSelectedSkill] = useState('');

  const games = useMemo(() => catalogQuery.data?.items ?? [], [catalogQuery.data?.items]);
  const patients = patientsQuery.data?.items ?? [];
  const progressGameSessions = useMemo(
    () => gameHistoryQuery.data?.items ?? [],
    [gameHistoryQuery.data?.items],
  );
  const progressTmfSessions = useMemo(
    () => tmfHistoryQuery.data?.items ?? [],
    [tmfHistoryQuery.data?.items],
  );

  const allActivities = useMemo<CatalogActivityItem[]>(() => {
    const gameItems: CatalogActivityItem[] = games.map((game) => {
      const matchedSlide = FEATURED_BY_SLUG.get(game.slug);
      const skills = matchedSlide
        ? matchedSlide.skills
        : Array.from(new Set([game.categoryLabel, MECHANIC_SKILL_LABELS[game.mechanicType]]));
      const resolvedImageUrl = game.coverImagePath
        ? resolveGameMediaUrl(game.coverImagePath)
        : matchedSlide?.thumbnailUrl;

      return {
        id: game.id,
        kind: 'jogo',
        kindBadge: 'Jogo',
        title: game.name,
        category: game.categoryLabel,
        description:
          game.description?.trim() ||
          matchedSlide?.description ||
          'Atividade fonoaudiológica interativa.',
        skills,
        theme: THEME_MAP[game.theme],
        ...(resolvedImageUrl ? { imageUrl: resolvedImageUrl } : {}),
        imageAlt: `Capa do jogo ${game.name}`,
        itemsCount: game.levelsCount,
        unitLabel: game.levelsCount === 1 ? 'Nível' : 'Níveis',
        actionLabel: 'Jogar',
        route: `/jogos/${game.slug}`,
      };
    });

    return [...gameItems, VOICE_TMF_ACTIVITY];
  }, [games]);

  const availableSkills = useMemo<string[]>(() => {
    const unique = new Set<string>();
    for (const item of allActivities) {
      for (const skill of item.skills) {
        unique.add(skill);
      }
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [allActivities]);

  const filteredActivities = useMemo<CatalogActivityItem[]>(() => {
    const normalizedQuery = normalizeFilterText(searchQuery);

    return allActivities.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) {
        return false;
      }

      if (selectedSkill && !item.skills.includes(selectedSkill)) {
        return false;
      }

      if (normalizedQuery) {
        const haystacks = [item.title, item.category, item.description, ...item.skills];
        const matches = haystacks.some((text) =>
          normalizeFilterText(text).includes(normalizedQuery),
        );
        if (!matches) {
          return false;
        }
      }

      return true;
    });
  }, [allActivities, kindFilter, searchQuery, selectedSkill]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || kindFilter !== 'all' || selectedSkill !== '';

  const handleClearFilters = () => {
    setSearchQuery('');
    setKindFilter('all');
    setSelectedSkill('');
  };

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
        {/* Barra de Filtros */}
        <section
          aria-label="Filtros do catálogo"
          className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
            {/* Busca por nome ou habilidade */}
            <div className={cn('space-y-1.5', canManagePatients ? 'lg:col-span-4' : 'lg:col-span-5')}>
              <label
                htmlFor="catalog-search-input"
                className="block text-xs font-semibold text-foreground"
              >
                Pesquisar
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  id="catalog-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Buscar por nome do jogo, exercício ou habilidade..."
                  aria-label="Pesquisar por nome ou habilidade"
                  className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Limpar busca"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Tipo: Ambos / Jogos / Exercícios */}
            <div className="space-y-1.5 lg:col-span-3">
              <span className="block text-xs font-semibold text-foreground">Tipo</span>
              <div
                role="group"
                aria-label="Filtrar por tipo"
                className="inline-flex h-10 w-full items-center rounded-xl border border-border bg-background p-1"
              >
                {KIND_FILTER_OPTIONS.map((option) => {
                  const isActive = kindFilter === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setKindFilter(option.value)}
                      className={cn(
                        'flex-1 h-full rounded-lg px-2 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                        isActive
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Habilidade desejada */}
            <div className={cn('space-y-1.5', canManagePatients ? 'lg:col-span-2' : 'lg:col-span-4')}>
              <label
                htmlFor="catalog-skill-filter"
                className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Habilidade desejada</span>
              </label>
              <select
                id="catalog-skill-filter"
                aria-label="Habilidade desejada"
                value={selectedSkill}
                onChange={(event) => setSelectedSkill(event.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Todas as habilidades</option>
                {availableSkills.map((skill) => (
                  <option key={skill} value={skill}>
                    {skill}
                  </option>
                ))}
              </select>
            </div>

            {/* Selecionar paciente (PROFISSIONAL / AUTONOMO) */}
            {canManagePatients && (
              <div className="space-y-1.5 lg:col-span-3">
                <label
                  htmlFor="catalog-patient-filter"
                  className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
                >
                  <UserCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Paciente</span>
                </label>
                <select
                  id="catalog-patient-filter"
                  aria-label="Selecionar paciente"
                  value={selectedPatient?.id ?? ''}
                  disabled={patientsQuery.isLoading}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (!value) {
                      clearPatient();
                      return;
                    }
                    const chosen = patients.find((item) => item.id === value);
                    if (chosen) {
                      selectPatient({
                        id: chosen.id,
                        name: chosen.name,
                        ageGroup: chosen.ageGroup,
                      });
                    }
                  }}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                >
                  <option value="">
                    {patientsQuery.isLoading
                      ? 'Carregando pacientes...'
                      : 'Modo teste (sem paciente)'}
                  </option>
                  {patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.name} ({patient.ageGroup})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50">
            <p className="text-xs font-medium text-muted-foreground" aria-live="polite">
              Exibindo {filteredActivities.length} de {allActivities.length}{' '}
              {allActivities.length === 1 ? 'atividade' : 'atividades'}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="h-8 text-xs font-semibold text-primary hover:text-primary-hover"
              >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Limpar filtros
              </Button>
            )}
          </div>
        </section>

        {catalogQuery.isError && (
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
        )}

        {catalogQuery.isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            <Skeleton className="h-72 w-full rounded-2xl" />
            <Skeleton className="h-72 w-full rounded-2xl" />
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
        ) : filteredActivities.length === 0 ? (
          <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-10 text-center">
            <Gamepad2 className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
            <h2 className="text-lg font-bold text-foreground">
              {hasActiveFilters
                ? 'Nenhuma atividade encontrada com os filtros atuais'
                : 'Nenhuma atividade disponível no momento'}
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              {hasActiveFilters
                ? 'Tente ajustar a pesquisa, o tipo ou a habilidade desejada para ver mais opções.'
                : userRole === 'PACIENTE'
                  ? 'Seu fonoaudiólogo ainda não liberou jogos no seu plano terapêutico ativo. Assim que um jogo for prescrito, ele aparecerá aqui.'
                  : 'Ainda não há jogos ativos cadastrados no catálogo da plataforma.'}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClearFilters}
                className="mt-1"
              >
                <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Limpar filtros
              </Button>
            )}
          </section>
        ) : (
          <section
            aria-label="Lista de jogos e exercícios disponíveis"
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filteredActivities.map((item, index) => {
              const cardProgress = shouldLoadProgress
                ? item.kind === 'exercicio'
                  ? buildTmfCardProgress(progressTmfSessions)
                  : buildGameCardProgress(item.id, item.itemsCount, progressGameSessions)
                : canManagePatients
                  ? buildPlaceholderGameProgress(item.itemsCount, item.kind === 'exercicio')
                  : undefined;

              return (
                <GameCard
                  key={item.id}
                  id={item.id}
                  title={item.title}
                  category={item.category}
                  itemsCount={item.itemsCount}
                  {...(item.unitLabel ? { unitLabel: item.unitLabel } : {})}
                  {...(item.footerMeta ? { footerMeta: item.footerMeta } : {})}
                  kindBadge={item.kindBadge}
                  skills={item.skills}
                  progress={cardProgress}
                  actionLabel={item.actionLabel}
                  theme={item.theme}
                  {...(item.imageUrl ? { imageUrl: item.imageUrl } : {})}
                  imageAlt={item.imageAlt}
                  style={{ animationDelay: `${index * 50}ms` }}
                  className="animate-stagger-in"
                  onPlay={() => navigate(item.route)}
                />
              );
            })}
          </section>
        )}
      </div>
    </GamesAppShell>
  );
}
