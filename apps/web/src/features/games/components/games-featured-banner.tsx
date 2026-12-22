import * as React from 'react';
import { ChevronLeft, ChevronRight, Play, Sparkles } from 'lucide-react';
import type { GameCatalogItem, GameMechanicType } from '@fono/shared';
import { resolveGameMediaUrl } from '@/lib/media-url';
import { cn } from '@/lib/utils';

export const FEATURED_BANNER_INTERVAL_MS = 5000;

export interface FeaturedGameSlide {
  id: string;
  slug?: string | undefined;
  name: string;
  description: string;
  thumbnailUrl: string;
  fallbackThumbnailUrl: string;
  skills: readonly string[];
  isPlayable: boolean;
}

const MECHANIC_SKILL_LABELS: Record<GameMechanicType, string> = {
  ASSOCIACAO: 'Associação Som-Imagem',
  MEMORIA: 'Memória Auditiva',
  SEQUENCIA: 'Sequenciamento Sonoro',
};

export const DEFAULT_FEATURED_GAMES: readonly FeaturedGameSlide[] = [
  {
    id: 'featured-associacao-som-imagem',
    slug: 'associacao-som-imagem',
    name: 'Associação Som-Imagem',
    description:
      'Ouça o estímulo sonoro com atenção e selecione a figura correspondente em níveis progressivos.',
    thumbnailUrl: '/images/games/associacao-som-imagem.jpg',
    fallbackThumbnailUrl: '/images/games/associacao-som-imagem.jpg',
    skills: ['Discriminação Auditiva', 'Compreensão Lexical', 'Pares Mínimos'],
    isPlayable: false,
  },
  {
    id: 'featured-eco-das-palavras',
    slug: 'eco-das-palavras',
    name: 'Eco das Palavras',
    description:
      'Reconheça palavras isoladas apresentadas por áudio e associe rapidamente ao significado visual correto.',
    thumbnailUrl: '/images/games/eco-das-palavras.jpg',
    fallbackThumbnailUrl: '/images/games/eco-das-palavras.jpg',
    skills: ['Compreensão de Palavras Isoladas', 'Decodificação Lexical', 'Atenção Auditiva'],
    isPlayable: false,
  },
  {
    id: 'featured-detetive-das-silabas',
    slug: 'detetive-das-silabas',
    name: 'Detetive das Sílabas',
    description:
      'Explore os sons das palavras, identifique sílabas iniciais e descubra combinações sonoras.',
    thumbnailUrl: '/images/games/detetive-das-silabas.jpg',
    fallbackThumbnailUrl: '/images/games/detetive-das-silabas.jpg',
    skills: ['Consciência Fonológica', 'Segmentação Silábica', 'Rima e Aliteração'],
    isPlayable: false,
  },
  {
    id: 'featured-trilha-memoria-sonora',
    slug: 'trilha-memoria-sonora',
    name: 'Trilha da Memória Sonora',
    description:
      'Avance pela trilha memorizando sequências de sons e ritmos cada vez mais desafiadores.',
    thumbnailUrl: '/images/games/trilha-memoria-sonora.jpg',
    fallbackThumbnailUrl: '/images/games/trilha-memoria-sonora.jpg',
    skills: ['Memória Operacional Auditiva', 'Sequenciamento Sonoro', 'Foco Sustentado'],
    isPlayable: false,
  },
  {
    id: 'featured-aventura-das-vogais',
    slug: 'aventura-das-vogais',
    name: 'Aventura das Vogais',
    description:
      'Pratique sons vocálicos, percepção fonêmica e fluidez articulatória em desafios lúdicos.',
    thumbnailUrl: '/images/games/aventura-das-vogais.jpg',
    fallbackThumbnailUrl: '/images/games/aventura-das-vogais.jpg',
    skills: ['Articulação Vocálica', 'Percepção Fonêmica', 'Expressão Oral'],
    isPlayable: false,
  },
];

export interface BuildFeaturedSlidesOptions {
  onlyAvailableGames?: boolean | undefined;
}

export function buildFeaturedSlides(
  catalogGames: readonly GameCatalogItem[] = [],
  options: BuildFeaturedSlidesOptions = {},
): FeaturedGameSlide[] {
  const { onlyAvailableGames = false } = options;
  const bySlug = new Map<string, GameCatalogItem>();
  for (const game of catalogGames) {
    bySlug.set(game.slug, game);
  }

  const matchedSlugs = new Set<string>();

  const mergedDefaults: FeaturedGameSlide[] = DEFAULT_FEATURED_GAMES.flatMap((fallback) => {
    const apiGame = fallback.slug ? bySlug.get(fallback.slug) : undefined;
    if (!apiGame) {
      return onlyAvailableGames ? [] : [fallback];
    }
    matchedSlugs.add(apiGame.slug);

    const mergedSkills = fallback.skills.includes(apiGame.categoryLabel)
      ? fallback.skills
      : [apiGame.categoryLabel, ...fallback.skills];

    return [
      {
        id: apiGame.id,
        slug: apiGame.slug,
        name: apiGame.name,
        description: apiGame.description?.trim() || fallback.description,
        thumbnailUrl: apiGame.coverImagePath
          ? resolveGameMediaUrl(apiGame.coverImagePath)
          : fallback.thumbnailUrl,
        fallbackThumbnailUrl: fallback.thumbnailUrl,
        skills: mergedSkills,
        isPlayable: true,
      },
    ];
  });

  const extraSlides: FeaturedGameSlide[] = catalogGames
    .filter((game) => !matchedSlugs.has(game.slug))
    .map((game, index) => {
      const fallbackSlide =
        DEFAULT_FEATURED_GAMES[index % DEFAULT_FEATURED_GAMES.length] ?? DEFAULT_FEATURED_GAMES[0]!;
      const skills = Array.from(
        new Set([game.categoryLabel, MECHANIC_SKILL_LABELS[game.mechanicType]]),
      );
      return {
        id: game.id,
        slug: game.slug,
        name: game.name,
        description:
          game.description?.trim() ||
          'Atividade fonoaudiológica interativa disponível no catálogo clínico.',
        thumbnailUrl: game.coverImagePath
          ? resolveGameMediaUrl(game.coverImagePath)
          : fallbackSlide.thumbnailUrl,
        fallbackThumbnailUrl: fallbackSlide.thumbnailUrl,
        skills,
        isPlayable: true,
      };
    });

  return [...mergedDefaults, ...extraSlides];
}

export interface GamesFeaturedBannerProps {
  games?: readonly GameCatalogItem[] | undefined;
  onPlayGame?: ((slug: string) => void) | undefined;
  onlyAvailableGames?: boolean | undefined;
}

export const GamesFeaturedBanner: React.FC<GamesFeaturedBannerProps> = ({
  games = [],
  onPlayGame,
  onlyAvailableGames = false,
}) => {
  const slides = React.useMemo(
    () => buildFeaturedSlides(games, { onlyAvailableGames }),
    [games, onlyAvailableGames],
  );
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [timerKey, setTimerKey] = React.useState(0);
  const [failedImages, setFailedImages] = React.useState<Set<string>>(() => new Set());

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const currentSlide = slides[safeIndex];

  React.useEffect(() => {
    if (slides.length <= 1) {
      return;
    }
    const intervalId = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, FEATURED_BANNER_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [slides.length, timerKey]);

  if (!currentSlide) {
    return null;
  }

  const handleSelectSlide = (index: number) => {
    setActiveIndex(index);
    setTimerKey((prev) => prev + 1);
  };

  const handlePrev = () => {
    const nextIndex = (safeIndex - 1 + slides.length) % slides.length;
    handleSelectSlide(nextIndex);
  };

  const handleNext = () => {
    const nextIndex = (safeIndex + 1) % slides.length;
    handleSelectSlide(nextIndex);
  };

  const imageSrc = failedImages.has(currentSlide.id)
    ? currentSlide.fallbackThumbnailUrl
    : currentSlide.thumbnailUrl;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Jogos em destaque"
      className="relative overflow-hidden rounded-3xl bg-surface-dark text-surface-dark-foreground shadow-xl border border-brand-light/30"
    >
      {/* Brilhos decorativos sutis */}
      <div
        className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-highlight/20 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-0 left-1/4 h-44 w-44 rounded-full bg-primary/40 blur-2xl"
        aria-hidden="true"
      />

      <div className="relative grid grid-cols-1 lg:grid-cols-12 items-center gap-6 p-5 sm:p-7">
        {/* Coluna da Thumbnail */}
        <div className="lg:col-span-5">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-surface-dark/40 ring-2 ring-brand-light/40 shadow-lg">
            <img
              key={currentSlide.id}
              src={imageSrc}
              alt={`Thumbnail do jogo ${currentSlide.name}`}
              onError={() => {
                if (!failedImages.has(currentSlide.id)) {
                  setFailedImages((prev) => new Set([...prev, currentSlide.id]));
                }
              }}
              className="h-full w-full object-cover object-center transition-transform duration-500 ease-out"
            />
          </div>
        </div>

        {/* Coluna de Informações */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-4 min-w-0">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-dark-foreground/10 border border-surface-dark-foreground/20 px-3 py-1 text-xs font-semibold text-surface-dark-foreground">
                <Sparkles className="h-3.5 w-3.5 text-highlight" aria-hidden="true" />
                Jogos em Destaque
              </span>
              <span className="text-xs font-bold text-surface-dark-foreground/80 tabular-nums">
                {safeIndex + 1} / {slides.length}
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                {currentSlide.name}
              </h2>
              <p className="text-sm text-surface-dark-foreground/80 leading-relaxed max-w-2xl">
                {currentSlide.description}
              </p>
            </div>

            <div className="space-y-2 pt-1">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-surface-dark-foreground/70">
                Habilidades trabalhadas
              </span>
              <div className="flex flex-wrap gap-2">
                {currentSlide.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center rounded-full bg-highlight/20 border border-highlight/40 px-3 py-1 text-xs font-semibold text-highlight"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Ação + Controles do Carrossel */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-surface-dark-foreground/15">
            <div>
              {currentSlide.isPlayable && currentSlide.slug && onPlayGame ? (
                <button
                  type="button"
                  onClick={() => onPlayGame(currentSlide.slug!)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-highlight hover:bg-highlight-hover text-highlight-foreground font-bold text-sm px-5 border-b-4 border-status-easy active:translate-y-[2px] active:border-b-2 shadow-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Jogar agora</span>
                </button>
              ) : (
                <span className="inline-flex items-center rounded-full bg-surface-dark-foreground/10 border border-surface-dark-foreground/20 px-3 py-1.5 text-xs font-semibold text-surface-dark-foreground/90">
                  Prévia do catálogo
                </span>
              )}
            </div>

            {slides.length > 1 && (
              <div className="flex items-center gap-3">
                {/* Indicadores */}
                <div className="flex items-center gap-1.5" role="tablist" aria-label="Selecionar jogo em destaque">
                  {slides.map((slide, index) => {
                    const isActive = index === safeIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Ver jogo ${index + 1}: ${slide.name}`}
                        onClick={() => handleSelectSlide(index)}
                        className={cn(
                          'h-2 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          isActive
                            ? 'w-7 bg-highlight'
                            : 'w-2 bg-surface-dark-foreground/30 hover:bg-surface-dark-foreground/60',
                        )}
                      />
                    );
                  })}
                </div>

                {/* Botões Anterior / Próximo */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Jogo anterior"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-dark-foreground/20 bg-surface-dark-foreground/10 text-surface-dark-foreground hover:bg-surface-dark-foreground/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Próximo jogo"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-dark-foreground/20 bg-surface-dark-foreground/10 text-surface-dark-foreground hover:bg-surface-dark-foreground/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
