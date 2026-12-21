import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Home,
  BookOpen,
  Gamepad2,
  Users,
  Bell,
  Clock,
  LogIn,
  PlayCircle,
  ArrowUpRight,
  Sparkles,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserX,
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
import { PatientsView } from '@/features/patients/components/patients-view';
import { PatientModal } from '@/features/patients/components/patient-modal';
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
  lastLoginAt: string;
  loggedInToday?: boolean | undefined;
}

const INITIAL_RECENT_PATIENTS: RecentPatient[] = [
  {
    id: 'p1',
    name: 'Lucas Gabriel Silveira',
    age: '7 anos',
    condition: 'Troca articulatória (/r/ e /l/)',
    lastLoginAt: '21/12/2026 às 14:30',
    loggedInToday: true,
  },
  {
    id: 'p2',
    name: 'Helena Duarte Ramos',
    age: '5 anos',
    condition: 'Atraso simples de linguagem',
    lastLoginAt: '20/12/2026 às 10:15',
  },
  {
    id: 'p3',
    name: 'Theo Mendonça',
    age: '8 anos',
    condition: 'Consciência fonológica e rima',
    lastLoginAt: '18/12/2026 às 16:40',
  },
];

function getPatientInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return (parts[0] ?? 'P').slice(0, 2).toUpperCase();
  const first = parts[0]?.[0] ?? '';
  const last = parts[parts.length - 1]?.[0] ?? '';
  return `${first}${last}`.toUpperCase();
}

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
  const catalogGames = catalogQuery.data?.items ?? [];
  const [activeNav, setActiveNav] = React.useState('home');
  const [isSidebarCollapsed, toggleSidebarCollapsed] = useSidebarCollapsed();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [selectedPatientContext, setSelectedPatientContext] = React.useState<Patient | null>(null);
  const [recentPatients, setRecentPatients] = React.useState<RecentPatient[]>(
    INITIAL_RECENT_PATIENTS,
  );
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isPatientModalOpen, setIsPatientModalOpen] = React.useState(false);

  const user = session?.user;
  const { displayName } = useUserProfile(
    user?.id,
    user?.name,
    firebaseUser?.photoURL ?? null,
  );
  const firstName = displayName.trim().split(/\s+/)[0] || 'Usuário';

  const filteredRecentPatients = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return recentPatients;
    return recentPatients.filter(
      (patient) =>
        patient.name.toLowerCase().includes(query) ||
        patient.condition.toLowerCase().includes(query) ||
        patient.lastLoginAt.toLowerCase().includes(query),
    );
  }, [recentPatients, searchQuery]);

  const handleCreatePatientFromHome = (patient: Patient) => {
    const newRecent: RecentPatient = {
      id: patient.id,
      name: patient.nome,
      age: patient.idadeCalculada || patient.faixa_etaria,
      condition: patient.condicaoClinica || 'Avaliação inicial',
      lastLoginAt: 'Primeiro acesso pendente',
    };
    setRecentPatients((prev) => [newRecent, ...prev]);
    setIsPatientModalOpen(false);
    toast.success(`Paciente "${patient.nome}" cadastrado com sucesso!`);
  };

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
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Buscar paciente..."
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

        {/* 3. ÁREA PRINCIPAL */}
        <main className="flex-1 flex flex-col p-6 lg:p-10 space-y-8 overflow-y-auto">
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
            {/* BANNER DE ENERGIA (Opção A — Degradê Principal → Claro com CTA em Destaque) */}
            <section
              aria-label="Painel fonoaudiológico"
              className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary via-primary to-brand-light p-6 sm:p-8 text-primary-foreground shadow-md"
            >
              {/* Camadas decorativas suaves */}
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
                    Painel Fonoaudiológico
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                    Bem-vindo(a), {firstName}!
                  </h1>
                  <p className="text-sm text-primary-foreground/85">
                    Acompanhe seus pacientes com energia e precisão. Gestão clínica humanizada.
                  </p>
                </div>

                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsPatientModalOpen(true)}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-highlight hover:bg-highlight-hover text-highlight-foreground font-bold text-sm px-5 border-b-4 border-status-easy active:translate-y-[2px] active:border-b-2 shadow-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Cadastrar paciente</span>
                  </button>
                </div>
              </div>
            </section>

            {/* PACIENTES RECENTES (Exibindo apenas a última data/hora de login) */}
            <section aria-label="Pacientes recentes" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-foreground">Pacientes Recentes</h2>
                  <p className="text-xs text-muted-foreground">
                    Últimos acessos registrados na plataforma.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveNav('patients')}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-primary hover:bg-primary/10 hover:text-primary-hover transition-colors"
                >
                  <span>Ver todos</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {filteredRecentPatients.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card-patient p-10 text-center shadow-xs">
                  <Users className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-foreground">
                      Nenhum paciente encontrado
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Tente buscar por outro nome ou limpe o filtro de pesquisa.
                    </p>
                  </div>
                  {searchQuery && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSearchQuery('')}
                      className="rounded-xl"
                    >
                      Limpar busca
                    </Button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredRecentPatients.map((patient, index) => (
                    <article
                      key={patient.id}
                      style={{ animationDelay: `${index * 50}ms` }}
                      className="animate-stagger-in bg-card-patient rounded-2xl p-5 border border-border shadow-xs hover:-translate-y-0.5 hover:shadow-md transition-all flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-light-subtle text-primary font-extrabold text-sm ring-2 ring-brand-light/25">
                          <span aria-hidden="true">{getPatientInitials(patient.name)}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-bold text-sm text-foreground leading-tight truncate">
                              {patient.name}
                            </h3>
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground font-semibold shrink-0">
                              {patient.age}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                            {patient.condition}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded-xl bg-background px-3.5 py-2.5 border border-border/70">
                        <div className="flex items-center gap-2 min-w-0">
                          {patient.loggedInToday ? (
                            <LogIn className="h-4 w-4 shrink-0 text-status-easy" aria-hidden="true" />
                          ) : (
                            <Clock className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                          )}
                          <div className="min-w-0">
                            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                              Último login
                            </span>
                            <span className="block truncate text-xs font-bold text-foreground tabular-nums">
                              {patient.lastLoginAt}
                            </span>
                          </div>
                        </div>

                        {patient.loggedInToday && (
                          <span className="shrink-0 rounded-full bg-highlight-subtle px-2 py-0.5 text-[10px] font-bold text-highlight-foreground">
                            Hoje
                          </span>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* 6. TELA DE EXERCÍCIOS & JOGOS (QUANDO CLICADA NA SIDEBAR) */}
        {activeNav === 'lessons' && (
          <div key="tab-lessons" className="space-y-6">
            <GamesFeaturedBanner
              games={catalogGames}
              onPlayGame={(slug) => navigate(`/jogos/${slug}`)}
            />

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

      <PatientModal
        isOpen={isPatientModalOpen}
        onClose={() => setIsPatientModalOpen(false)}
        onSave={handleCreatePatientFromHome}
      />
    </div>
  );
};
