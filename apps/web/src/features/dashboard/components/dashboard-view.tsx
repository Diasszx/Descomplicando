import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Home,
  BookOpen,
  Gamepad2,
  Users,
  Activity,
  Bell,
  Search,
  CheckCircle2,
  PlayCircle,
  ArrowUpRight,
  Sparkles,
  ShieldCheck,
  UserCheck,
  UserX,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { GameThemeVariant } from '@fono/shared';
import { AppTopbar } from '@/components/layout/app-topbar';
import { GameCard, type GameCategoryTheme } from '@/components/ui/game-card';
import { AnimatedCounter } from '@/components/ui/animated-counter';
import { AnimatedProgressBar } from '@/components/ui/animated-progress-bar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useGamesCatalog } from '@/features/games/hooks/use-games-catalog';
import { resolveGameMediaUrl } from '@/lib/media-url';
import { cn } from '@/lib/utils';
import { PatientsView } from '@/features/patients/components/patients-view';
import { type Patient } from '@/features/patients/types';

interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  to?: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'games', label: 'Jogos', icon: Gamepad2, to: '/jogos' },
  { id: 'patients', label: 'Pacientes', icon: Users },
  { id: 'lessons', label: 'Exercícios & Jogos', icon: BookOpen },
];

interface RecentPatient {
  id: string;
  name: string;
  age: string;
  condition: string;
  lastSession: string;
  progressPercent: number;
}

const RECENT_PATIENTS: RecentPatient[] = [
  {
    id: 'p1',
    name: 'Lucas Gabriel Silveira',
    age: '7 anos',
    condition: 'Troca articulatória (/r/ e /l/)',
    lastSession: 'Hoje às 14:30',
    progressPercent: 78,
  },
  {
    id: 'p2',
    name: 'Helena Duarte Ramos',
    age: '5 anos',
    condition: 'Atraso simples de linguagem',
    lastSession: 'Ontem às 10:00',
    progressPercent: 64,
  },
  {
    id: 'p3',
    name: 'Theo Mendonça',
    age: '8 anos',
    condition: 'Consciência fonológica e rima',
    lastSession: '18/11 às 16:00',
    progressPercent: 90,
  },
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
  const { session, sessionError, retrySessionSync } = useAuth();
  const catalogQuery = useGamesCatalog();
  const catalogGames = catalogQuery.data?.items ?? [];
  const [activeNav, setActiveNav] = React.useState('home');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [selectedPatientContext, setSelectedPatientContext] = React.useState<Patient | null>(null);

  const user = session?.user;

  const showFeedback = (
    msg: string,
    variant: 'success' | 'info' = 'info',
    durationMs = 3500,
  ) => {
    if (variant === 'success') {
      toast.success(msg, { duration: durationMs });
      return;
    }
    toast.info(msg, { duration: durationMs });
  };

  const handleNavClick = (itemId: string) => {
    setActiveNav(itemId);
    setIsMobileMenuOpen(false);
  };

  const handleActionClick = (msg: string, variant: 'success' | 'info' = 'info') => {
    showFeedback(msg, variant, 3500);
  };

  const handleSelectPatientContext = (patient: Patient | null) => {
    setSelectedPatientContext(patient);
    if (patient) {
      showFeedback(
        `Contexto ativo: ${patient.nome}. Partidas gravadas no prontuário.`,
        'success',
        4000,
      );
    } else {
      showFeedback('Contexto livre: Seu Perfil Profissional (modo testes).', 'info', 3500);
    }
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

        <div className="rounded-2xl bg-sidebar-card border border-sidebar-card-border p-4 space-y-2.5 shadow-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-highlight" aria-hidden="true" />
            <h4 className="font-bold text-xs text-sidebar-foreground">Ambiente Clínico</h4>
          </div>
          <p className="text-[12px] leading-relaxed text-sidebar-muted">
            Acompanhe o engajamento dos exercícios lúdicos em tempo real com relatórios detalhados.
          </p>
          <Button
            type="button"
            variant="gamified"
            size="sm"
            onClick={() => {
              setIsMobileMenuOpen(false);
              handleActionClick('Acessando configurações do plano clínico.');
            }}
            className="w-full rounded-xl"
          >
            Ver Relatório Geral
          </Button>
        </div>
      </div>
    ) : (
      <div className="flex justify-center pb-2 animate-in fade-in duration-200">
        <button
          type="button"
          onClick={() => handleActionClick('Acessando configurações do plano clínico.')}
          title="Ambiente Clínico - Ver Relatório"
          className="p-2.5 rounded-xl bg-sidebar-card border border-sidebar-card-border text-highlight hover:bg-sidebar-card/80 transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Sparkles className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans antialiased">
      {/* 1. BARRA SUPERIOR (Logo, Nome, Boas-vindas e Perfil) */}
      <AppTopbar
        homeTo="/dashboard"
        subtitle="Saúde & Educação"
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        rightSlot={
          <button
            type="button"
            onClick={() => handleActionClick('Nenhuma notificação pendente.')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-topbar-foreground/20 bg-topbar-foreground/10 text-topbar-foreground hover:bg-topbar-foreground/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Notificações"
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
          </button>
        }
      />

      {/* Drawer de navegação mobile */}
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

      {/* 2. CORPO PRINCIPAL: SIDEBAR DE SEÇÕES + CONTEÚDO */}
      <div className="flex flex-1 min-h-0">
        <aside
          className={cn(
            'bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex-col justify-between shrink-0 hidden md:flex transition-all duration-300 ease-in-out',
            isSidebarCollapsed ? 'w-20 p-3' : 'w-64 p-5',
          )}
        >
          <div className="space-y-5">
            {/* Cabeçalho discreto da sidebar + botão recolher/expandir */}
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
                onClick={() => setIsSidebarCollapsed((prev) => !prev)}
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

        {/* 3. ÁREA PRINCIPAL */}
        <main className="flex-1 flex flex-col p-6 lg:p-10 space-y-8 overflow-y-auto">
          {/* Cabeçalho da Página */}
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl lg:text-3xl font-extrabold text-foreground tracking-tight">
                Painel Fonoaudiológico
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                Gestão clínica humanizada.
              </p>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Buscar"
                className="pl-9 pr-4 py-2 text-xs rounded-xl bg-card border border-border text-foreground placeholder-muted-foreground focus:outline-hidden focus:border-brand-light focus:ring-1 focus:ring-brand-light w-full sm:w-64 transition-all shadow-2xs"
              />
            </div>
          </header>

        {sessionError && (
          <Alert variant="destructive">
            <AlertDescription className="flex items-center justify-between gap-4 w-full">
              <span>{sessionError}</span>
              <Button type="button" size="sm" variant="outline" onClick={() => void retrySessionSync()}>
                Tentar novamente
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Banner do Context Switcher */}
        {selectedPatientContext && (
          <div className="p-4 rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-bold">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] uppercase tracking-wider font-extrabold text-primary">
                    Contexto de Atendimento Ativo
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-background border border-border text-foreground font-semibold">
                    {selectedPatientContext.faixa_etaria}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-foreground">
                  {selectedPatientContext.nome}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Meta: {selectedPatientContext.objetivoAtivo}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="gamified"
                size="sm"
                onClick={() => setActiveNav('lessons')}
                className="rounded-xl flex items-center gap-1.5"
              >
                <PlayCircle className="w-4 h-4" />
                <span>Jogar com Paciente</span>
              </Button>
              <button
                type="button"
                onClick={() => handleSelectPatientContext(null)}
                className="px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-background text-foreground text-xs font-semibold transition-colors flex items-center gap-1"
                title="Voltar para modo de testes livres do fonoaudiólogo"
              >
                <UserX className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Desmarcar</span>
              </button>
            </div>
          </div>
        )}

        {/* 3. CONTEÚDO CONDICIONAL DE ACORDO COM A ABA SELECIONADA */}
        {activeNav === 'patients' && (
          <PatientsView
            selectedPatientContextId={selectedPatientContext?.id}
            onSelectPatientContext={handleSelectPatientContext}
            onNavigateToGames={() => setActiveNav('lessons')}
          />
        )}

        {activeNav === 'home' && (
          <div key="tab-home" className="space-y-8">
            {/* 3.1 CARDS DE RESUMO CLÍNICO (Tokens Semânticos bg-card + Count-up + Stagger) */}
        <section aria-label="Resumo clínico rápido" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div
            style={{ animationDelay: '0ms' }}
            className="animate-stagger-in bg-card rounded-2xl p-5 border border-border shadow-xs hover:-translate-y-0.5 hover:shadow-md hover:border-primary/40 transition-all duration-200 flex items-center justify-between"
          >
            <div>
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                Pacientes Ativos
              </span>
              <AnimatedCounter
                value={24}
                delayMs={50}
                className="text-3xl font-black text-foreground mt-1 block"
              />
              <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full bg-highlight-subtle text-[11px] text-status-easy font-semibold">
                <CheckCircle2 className="w-3 h-3" /> 100% com plano atualizado
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
          </div>

          <div
            style={{ animationDelay: '50ms' }}
            className="animate-stagger-in bg-card rounded-2xl p-5 border border-border shadow-xs hover:-translate-y-0.5 hover:shadow-md hover:border-brand-light/50 transition-all duration-200 flex items-center justify-between"
          >
            <div>
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                Exercícios Realizados
              </span>
              <AnimatedCounter
                value={142}
                delayMs={100}
                className="text-3xl font-black text-foreground mt-1 block"
              />
              <span className="text-[11px] text-muted-foreground font-medium flex items-center gap-1 mt-1">
                <Activity className="w-3 h-3 text-brand-light" /> +18 nas últimas 24h
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-brand-light-subtle text-brand-light flex items-center justify-center">
              <Activity className="w-6 h-6" />
            </div>
          </div>

          <div
            style={{ animationDelay: '100ms' }}
            className="animate-stagger-in bg-card rounded-2xl p-5 border border-border shadow-xs hover:-translate-y-0.5 hover:shadow-md hover:border-highlight/60 transition-all duration-200 flex items-center justify-between"
          >
            <div>
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                Exercícios em Andamento
              </span>
              <AnimatedCounter
                value={8}
                delayMs={150}
                className="text-3xl font-black text-foreground mt-1 block"
              />
              <span className="text-[11px] text-status-easy font-medium flex items-center gap-1 mt-1">
                <PlayCircle className="w-3 h-3" /> 3 pacientes ativos agora
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-highlight-subtle text-highlight-foreground flex items-center justify-center">
              <PlayCircle className="w-6 h-6" />
            </div>
          </div>
        </section>

        {/* 4. PACIENTES RECENTES (Superfície bg-card-patient com border-border) */}
        <section aria-label="Pacientes recentes" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-foreground">
                Pacientes Recentes
              </h2>
              <p className="text-xs text-muted-foreground">
                Acompanhe o histórico clínico recente e evolução dos atendimentos.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav('patients')}
              className="text-xs font-bold text-primary hover:text-primary-hover flex items-center gap-1 transition-colors"
            >
              <span>Ver todos</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {RECENT_PATIENTS.map((patient, index) => (
              <div
                key={patient.id}
                style={{ animationDelay: `${(index + 3) * 50}ms` }}
                className="animate-stagger-in bg-card-patient rounded-2xl p-4 border border-border shadow-xs hover:-translate-y-0.5 hover:shadow-md hover:border-primary/50 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-sm text-foreground leading-tight">
                      {patient.name}
                    </h3>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary-hover font-semibold shrink-0">
                      {patient.age}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5 line-clamp-1">
                    {patient.condition}
                  </p>
                  <p className="text-[11px] text-foreground/70 mt-1">
                    Último atendimento: {patient.lastSession}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-border/40">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-foreground mb-1.5">
                    <span>Evolução terapêutica</span>
                    <span className="text-primary tabular-nums">{patient.progressPercent}%</span>
                  </div>
                  <AnimatedProgressBar
                    value={patient.progressPercent}
                    delayMs={(index + 3) * 50 + 120}
                    label={`Evolução terapêutica de ${patient.name}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. JOGOS E EXERCÍCIOS FONOAUDIOLÓGICOS */}
        <section aria-label="Catálogo de jogos e exercícios" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-foreground">
                Exercícios & Jogos Recomendados
              </h2>
              <p className="text-xs text-muted-foreground">
                Módulos interativos para treino articulatório, auditivo e cognitivo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav('lessons')}
              className="text-xs font-bold text-primary hover:text-primary-hover flex items-center gap-1 transition-colors"
            >
              <span>Explorar catálogo</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {catalogQuery.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" aria-busy="true">
              <Skeleton className="h-64 w-full rounded-2xl" />
              <Skeleton className="h-64 w-full rounded-2xl" />
              <Skeleton className="h-64 w-full rounded-2xl" />
            </div>
          ) : catalogQuery.isError ? (
            <Alert variant="destructive">
              <AlertDescription className="flex flex-wrap items-center justify-between gap-3 w-full">
                <span>Não foi possível carregar os jogos neste momento.</span>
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
          ) : catalogGames.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card p-8 text-center">
              <Gamepad2 className="w-8 h-8 text-muted-foreground" aria-hidden="true" />
              <h3 className="text-sm font-bold text-foreground">Nenhum jogo disponível no momento</h3>
              <p className="text-xs text-muted-foreground max-w-md">
                Ainda não há jogos ativos cadastrados no catálogo da plataforma.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {catalogGames.map((game, index) => (
                <GameCard
                  key={game.id}
                  id={game.id}
                  title={game.name}
                  itemsCount={game.levelsCount}
                  unitLabel={game.levelsCount === 1 ? 'Nível' : 'Níveis'}
                  category={game.categoryLabel}
                  theme={GAME_THEME_MAP[game.theme]}
                  {...(game.coverImagePath
                    ? { imageUrl: resolveGameMediaUrl(game.coverImagePath) }
                    : {})}
                  imageAlt={`Capa do jogo ${game.name}`}
                  style={{ animationDelay: `${(index + 6) * 50}ms` }}
                  className="animate-stagger-in"
                  onPlay={() => navigate(`/jogos/${game.slug}`)}
                />
              ))}
            </div>
          )}
        </section>
          </div>
        )}

        {/* 6. TELA DE EXERCÍCIOS & JOGOS (QUANDO CLICADA NA SIDEBAR) */}
        {activeNav === 'lessons' && (
          <div key="tab-lessons" className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold text-foreground">
                  Catálogo Clínico de Jogos & Exercícios
                </h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {selectedPatientContext
                    ? `Atendimento presencial ativo com ${selectedPatientContext.nome}. Os dados serão salvos no prontuário.`
                    : 'Modo teste livre do fonoaudiólogo. Os dados são salvos em seu histórico de profissional.'}
                </p>
              </div>

              {selectedPatientContext && (
                <div className="flex items-center gap-2">
                  <span className="text-xs px-3 py-1.5 rounded-xl bg-card border border-border text-foreground font-semibold">
                    Paciente: <strong>{selectedPatientContext.nome}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectPatientContext(null)}
                    className="text-xs px-3 py-1.5 rounded-xl border border-border bg-background text-muted-foreground hover:text-foreground font-semibold"
                  >
                    Desmarcar
                  </button>
                </div>
              )}
            </div>

            {catalogQuery.isLoading ? (
              <div
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
                aria-busy="true"
              >
                <Skeleton className="h-64 w-full rounded-2xl" />
                <Skeleton className="h-64 w-full rounded-2xl" />
                <Skeleton className="h-64 w-full rounded-2xl" />
              </div>
            ) : catalogQuery.isError ? (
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
            ) : catalogGames.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card p-10 text-center">
                <Gamepad2 className="w-9 h-9 text-muted-foreground" aria-hidden="true" />
                <h2 className="text-base font-bold text-foreground">
                  Nenhum jogo disponível no momento
                </h2>
                <p className="text-xs text-muted-foreground max-w-md">
                  Ainda não há jogos ativos cadastrados no catálogo da plataforma.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {catalogGames.map((game, index) => (
                  <GameCard
                    key={game.id}
                    id={game.id}
                    title={game.name}
                    itemsCount={game.levelsCount}
                    unitLabel={game.levelsCount === 1 ? 'Nível' : 'Níveis'}
                    category={game.categoryLabel}
                    theme={GAME_THEME_MAP[game.theme]}
                    {...(game.coverImagePath
                      ? { imageUrl: resolveGameMediaUrl(game.coverImagePath) }
                      : {})}
                    imageAlt={`Capa do jogo ${game.name}`}
                    style={{ animationDelay: `${index * 50}ms` }}
                    className="animate-stagger-in"
                    onPlay={() => navigate(`/jogos/${game.slug}`)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
        </main>
      </div>
    </div>
  );
};
