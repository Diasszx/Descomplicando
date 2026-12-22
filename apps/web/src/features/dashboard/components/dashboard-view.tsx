import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Home,
  BookOpen,
  Gamepad2,
  History,
  Bell,
  Sparkles,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { GameThemeVariant } from '@fono/shared';
import { AppTopbar } from '@/components/layout/app-topbar';
import { useSidebarCollapsed } from '@/components/layout/use-sidebar-collapsed';
import { GamesFeaturedBanner } from '@/features/games/components/games-featured-banner';
import { GameCard, type GameCategoryTheme } from '@/components/ui/game-card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useUserProfile } from '@/features/auth/hooks/use-user-profile';
import { useGamesCatalog } from '@/features/games/hooks/use-games-catalog';
import { resolveGameMediaUrl } from '@/lib/media-url';
import { cn } from '@/lib/utils';

interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  to?: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'games', label: 'Jogos', icon: Gamepad2, to: '/jogos' },
  { id: 'history', label: 'Histórico', icon: History, to: '/jogos/historico' },
  { id: 'lessons', label: 'Catálogo', icon: BookOpen },
];

const GAME_THEME_MAP: Record<GameThemeVariant, GameCategoryTheme> = {
  ROSE: 'rose',
  EMERALD: 'emerald',
  PURPLE: 'purple',
  BLUE: 'blue',
  AMBER: 'amber',
};

export const DashboardView: React.FC = () => {
  const navigate = useNavigate();
  const { session, firebaseUser, sessionError, retrySessionSync } = useAuth();
  const catalogQuery = useGamesCatalog();
  const catalogGames = React.useMemo(
    () => catalogQuery.data?.items ?? [],
    [catalogQuery.data?.items],
  );
  const [activeNav, setActiveNav] = React.useState('home');
  const [isSidebarCollapsed, toggleSidebarCollapsed] = useSidebarCollapsed();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');

  const user = session?.user;
  const { displayName } = useUserProfile(
    user?.id,
    user?.name,
    firebaseUser?.photoURL ?? null,
  );
  const firstName = displayName.trim().split(/\s+/)[0] || 'Usuário';

  const filteredGames = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return catalogGames;
    return catalogGames.filter(
      (game) =>
        game.name.toLowerCase().includes(query) ||
        game.categoryLabel.toLowerCase().includes(query) ||
        (game.description?.toLowerCase().includes(query) ?? false),
    );
  }, [catalogGames, searchQuery]);

  const handleNavClick = (itemId: string) => {
    setActiveNav(itemId);
    setIsMobileMenuOpen(false);
  };

  const renderNavItems = (collapsed: boolean) => (
    <nav className="space-y-1.5" aria-label="Menu principal">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isSelected = activeNav === item.id;
        const itemClasses = cn(
          'relative w-full flex items-center rounded-xl text-sm font-medium transition-all duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          collapsed ? 'justify-center p-3' : 'gap-3 px-3.5 py-2.5',
          isSelected
            ? 'bg-sidebar-active text-sidebar-active-foreground shadow-sm ring-1 ring-brand-light/40 font-semibold'
            : 'text-sidebar-foreground/80 hover:bg-sidebar-card hover:text-sidebar-foreground',
        );

        const activeIndicator = isSelected && (
          <span
            className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-highlight"
            aria-hidden="true"
          />
        );

        if (item.to) {
          return (
            <Link
              key={item.id}
              to={item.to}
              onClick={() => setIsMobileMenuOpen(false)}
              title={collapsed ? item.label : undefined}
              className={itemClasses}
            >
              {activeIndicator}
              <Icon
                className={cn('w-5 h-5 shrink-0', isSelected && 'text-highlight')}
                aria-hidden="true"
              />
              {!collapsed && (
                <span className="truncate animate-in fade-in duration-200">{item.label}</span>
              )}
            </Link>
          );
        }

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNavClick(item.id)}
            title={collapsed ? item.label : undefined}
            className={itemClasses}
          >
            {activeIndicator}
            <Icon
              className={cn('w-5 h-5 shrink-0', isSelected && 'text-highlight')}
              aria-hidden="true"
            />
            {!collapsed && (
              <span className="truncate animate-in fade-in duration-200">{item.label}</span>
            )}
          </button>
        );
      })}
    </nav>
  );

  const renderSidebarCards = (collapsed: boolean) =>
    !collapsed ? (
      <div className="space-y-3 animate-in fade-in duration-200">
        {user && !user.mfaEnabled && (
          <div className="rounded-2xl bg-sidebar-card border border-sidebar-card-border p-4 space-y-2.5 shadow-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand-light" aria-hidden="true" />
              <h4 className="font-bold text-xs text-sidebar-foreground">Proteção extra</h4>
            </div>
            <p className="text-[11px] leading-relaxed text-sidebar-muted">
              Ative a verificação em duas etapas (TOTP) no aplicativo autenticador.
            </p>
            <Link
              to="/mfa/configurar"
              onClick={() => setIsMobileMenuOpen(false)}
              className="inline-flex w-full items-center justify-center py-2 px-3 rounded-xl bg-brand-light hover:bg-brand-light-hover text-brand-light-foreground font-bold text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Configurar autenticação em 2 etapas (MFA)
            </Link>
          </div>
        )}
      </div>
    ) : null;

  const renderGamesGrid = () => {
    if (catalogQuery.isLoading) {
      return (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
          aria-busy="true"
        >
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      );
    }

    if (catalogQuery.isError) {
      return (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3 w-full">
            <span>Não foi possível carregar o catálogo de jogos neste momento.</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void catalogQuery.refetch()}
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      );
    }

    if (filteredGames.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card p-10 text-center">
          <Gamepad2 className="w-9 h-9 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-base font-bold text-foreground">
            Nenhum jogo disponível no momento
          </h2>
          <p className="text-xs text-muted-foreground max-w-md">
            {searchQuery
              ? 'Nenhum jogo corresponde à sua busca. Tente outro termo.'
              : 'Ainda não há jogos ativos cadastrados no catálogo da plataforma.'}
          </p>
          {searchQuery && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setSearchQuery('')}
              className="rounded-xl mt-1"
            >
              Limpar busca
            </Button>
          )}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filteredGames.map((game, index) => (
          <GameCard
            key={game.id}
            id={game.id}
            title={game.name}
            itemsCount={game.levelsCount}
            unitLabel={game.levelsCount === 1 ? 'Nível' : 'Níveis'}
            category={game.categoryLabel}
            theme={GAME_THEME_MAP[game.theme]}
            {...(game.coverImagePath ? { imageUrl: resolveGameMediaUrl(game.coverImagePath) } : {})}
            imageAlt={`Capa do jogo ${game.name}`}
            style={{ animationDelay: `${index * 50}ms` }}
            className="animate-stagger-in"
            onPlay={() => navigate(`/jogos/${game.slug}`)}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans antialiased">
      <AppTopbar
        homeTo="/dashboard"
        subtitle="Uso Autônomo"
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Buscar jogo..."
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        rightSlot={
          <button
            type="button"
            onClick={() => toast.info('Nenhuma notificação pendente.')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-topbar-foreground/20 bg-topbar-foreground/10 text-topbar-foreground hover:bg-topbar-foreground/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Notificações"
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
          </button>
        }
      />

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden bg-surface-dark/60 backdrop-blur-xs"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex flex-col justify-between p-5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-sidebar-muted">
                  Navegação
                </span>
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label="Fechar menu de navegação"
                  className="p-1.5 rounded-lg border border-sidebar-card-border bg-sidebar-card text-sidebar-foreground/80 hover:text-sidebar-foreground transition-colors"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              {renderNavItems(false)}
            </div>
            {renderSidebarCards(false)}
          </aside>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        <aside
          className={cn(
            'bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex-col justify-between shrink-0 hidden md:flex transition-all duration-300 ease-in-out',
            isSidebarCollapsed ? 'w-20 p-3' : 'w-64 p-5',
          )}
        >
          <div className="space-y-5">
            <div
              className={cn(
                'flex items-center',
                isSidebarCollapsed ? 'justify-center' : 'justify-between px-2',
              )}
            >
              {!isSidebarCollapsed && (
                <span className="text-[11px] font-bold uppercase tracking-wider text-sidebar-muted">
                  Navegação
                </span>
              )}
              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                aria-label={isSidebarCollapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
                title={isSidebarCollapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
                className="p-1.5 rounded-lg border border-sidebar-card-border bg-sidebar-card text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-card/80 transition-colors shrink-0 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {isSidebarCollapsed ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronLeft className="w-4 h-4" />
                )}
              </button>
            </div>

            {renderNavItems(isSidebarCollapsed)}
          </div>

          {renderSidebarCards(isSidebarCollapsed)}
        </aside>

        <main className="flex-1 flex flex-col p-6 lg:p-10 space-y-8 overflow-y-auto">
          {sessionError && (
            <Alert variant="destructive">
              <AlertDescription className="flex items-center justify-between gap-4 w-full">
                <span>{sessionError}</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void retrySessionSync()}
                >
                  Tentar novamente
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {activeNav === 'home' && (
            <div key="tab-home" className="space-y-8">
              <section
                aria-label="Boas-vindas"
                className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary via-primary to-brand-light p-6 sm:p-8 text-primary-foreground shadow-md"
              >
                <div
                  className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-highlight/20 blur-2xl"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-40 rounded-full bg-brand-light/25 blur-2xl"
                  aria-hidden="true"
                />

                <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-2.5 max-w-2xl">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-topbar-foreground/15 border border-topbar-foreground/20 px-3 py-1 text-xs font-semibold text-primary-foreground">
                      <Sparkles className="h-3.5 w-3.5 text-highlight" aria-hidden="true" />
                      Meu Espaço FonoGames
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                      Bem-vindo(a), {firstName}!
                    </h1>
                    <p className="text-sm text-primary-foreground/85">
                      Explore os jogos fonoaudiológicos ativos e acompanhe sua evolução pessoal.
                    </p>
                  </div>

                  <div className="shrink-0">
                    <Link
                      to="/jogos"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-highlight hover:bg-highlight-hover text-highlight-foreground font-bold text-sm px-5 border-b-4 border-status-easy active:translate-y-[2px] active:border-b-2 shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                    >
                      <Gamepad2 className="h-4 w-4" aria-hidden="true" />
                      <span>Explorar jogos</span>
                    </Link>
                  </div>
                </div>
              </section>

              <section aria-label="Jogos disponíveis" className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-foreground">Jogos Disponíveis</h2>
                  <p className="text-xs text-muted-foreground">
                    Atividades ativas disponíveis no catálogo oficial.
                  </p>
                </div>
                {renderGamesGrid()}
              </section>
            </div>
          )}

          {activeNav === 'lessons' && (
            <div key="tab-lessons" className="space-y-6">
              <GamesFeaturedBanner
                games={catalogGames}
                onPlayGame={(slug) => navigate(`/jogos/${slug}`)}
              />

              <div>
                <h1 className="text-xl font-bold text-foreground">Catálogo de Jogos</h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Escolha um jogo ativo abaixo para iniciar sua prática.
                </p>
              </div>

              {renderGamesGrid()}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
