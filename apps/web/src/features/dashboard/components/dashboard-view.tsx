import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Bell,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileBarChart2,
  Gamepad2,
  History,
  Home,
  Loader2,
  LogIn,
  Mail,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { PatientSummary } from '@fono/shared';
import { AppTopbar } from '@/components/layout/app-topbar';
import { HeroIllustration } from '@/components/layout/hero-illustration';
import { TeraSidebarFooter } from '@/components/layout/tera-logo';
import { useSidebarCollapsed } from '@/components/layout/use-sidebar-collapsed';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useUserProfile } from '@/features/auth/hooks/use-user-profile';
import { useGamesCatalog } from '@/features/games/hooks/use-games-catalog';
import { useGameHistory } from '@/features/games/hooks/use-game-history';
import { useClinicalContext } from '@/features/patients/context/clinical-context';
import { PatientModal } from '@/features/patients/components/patient-modal';
import { PatientAccessHistoryModal } from '@/features/patients/components/patient-access-history-modal';
import { usePatients } from '@/features/patients/hooks/use-patients';
import { useDeletePatient } from '@/features/patients/hooks/use-delete-patient';
import {
  formatPatientAgeLabel,
  formatPatientLastLogin,
  PLAN_STATUS_LABELS,
} from '@/features/patients/types';
import { cn } from '@/lib/utils';
import { calculateConsecutiveSessionDays } from '../utils/calculate-streak';

interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  to?: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Painel Inicial', icon: Home },
  { id: 'patients', label: 'Pacientes', icon: Users, to: '/pacientes' },
  { id: 'games', label: 'Jogos & Exercícios', icon: Gamepad2, to: '/jogos' },
  { id: 'history', label: 'Relatórios / Dashboard', icon: FileBarChart2, to: '/jogos/historico' },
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

export const DashboardView: React.FC = () => {
  const navigate = useNavigate();
  const { session, firebaseUser, sessionError, retrySessionSync } = useAuth();
  const { selectedPatient, selectPatient, clearPatient } = useClinicalContext();
  const patientsQuery = usePatients(true);
  const catalogQuery = useGamesCatalog();
  const historyQuery = useGameHistory(undefined, 50);
  const deletePatientMutation = useDeletePatient();

  const patients = React.useMemo(
    () => patientsQuery.data?.items ?? [],
    [patientsQuery.data?.items],
  );
  const activePatientsCount = React.useMemo(
    () => patients.filter((patient) => patient.activePlanStatus === 'ACTIVE').length,
    [patients],
  );
  const gamesCount = catalogQuery.data?.items.length ?? 0;
  const streakDays = React.useMemo(
    () => calculateConsecutiveSessionDays(historyQuery.data?.items ?? []),
    [historyQuery.data?.items],
  );

  const [isSidebarCollapsed, toggleSidebarCollapsed] = useSidebarCollapsed();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');

  const [isPatientModalOpen, setIsPatientModalOpen] = React.useState(false);
  const [editingPatient, setEditingPatient] = React.useState<PatientSummary | null>(null);
  const [historyPatient, setHistoryPatient] = React.useState<PatientSummary | null>(null);
  const [deletingPatient, setDeletingPatient] = React.useState<PatientSummary | null>(null);

  const user = session?.user;
  const { displayName } = useUserProfile(
    user?.id,
    user?.name,
    firebaseUser?.photoURL ?? null,
  );
  const firstName = displayName.trim().split(/\s+/)[0] || 'Usuário';

  const filteredPatients = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return patients;
    return patients.filter(
      (patient) =>
        patient.name.toLowerCase().includes(query) ||
        patient.email.toLowerCase().includes(query) ||
        patient.ageGroup.toLowerCase().includes(query) ||
        patient.releasedGames.some((game) => game.name.toLowerCase().includes(query)),
    );
  }, [patients, searchQuery]);

  const handleOpenCreateModal = () => {
    setEditingPatient(null);
    setIsPatientModalOpen(true);
  };

  const handleOpenEditModal = (patient: PatientSummary) => {
    setEditingPatient(patient);
    setIsPatientModalOpen(true);
  };

  const handleClosePatientModal = () => {
    setIsPatientModalOpen(false);
    setEditingPatient(null);
  };

  const handlePatientUpdated = (updated: PatientSummary) => {
    if (selectedPatient?.id === updated.id) {
      selectPatient({
        id: updated.id,
        name: updated.name,
        ageGroup: updated.ageGroup,
      });
    }
  };

  const handleToggleSelectPatient = (patient: PatientSummary) => {
    if (selectedPatient?.id === patient.id) {
      clearPatient();
      toast.info('Paciente desmarcado. Jogos e histórico voltaram ao seu perfil.');
      return;
    }

    selectPatient({
      id: patient.id,
      name: patient.name,
      ageGroup: patient.ageGroup,
    });
    toast.success(
      `${patient.name} selecionado(a). Os jogos e a sessão Histórico agora estão filtrados para este paciente.`,
    );
  };

  const handleOpenFullHistory = (patient: PatientSummary) => {
    selectPatient({
      id: patient.id,
      name: patient.name,
      ageGroup: patient.ageGroup,
    });
    setHistoryPatient(null);
    navigate('/jogos/historico');
  };

  const handleConfirmDelete = async () => {
    if (!deletingPatient) return;
    const target = deletingPatient;
    try {
      await deletePatientMutation.mutateAsync(target.id);
      if (selectedPatient?.id === target.id) {
        clearPatient();
      }
      toast.success(`Paciente "${target.name}" excluído com sucesso.`);
      setDeletingPatient(null);
    } catch {
      toast.error('Não foi possível excluir este paciente no momento. Tente novamente.');
    }
  };

  const renderNavItems = (collapsed: boolean) => (
    <nav className="space-y-1.5" aria-label="Menu principal">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isSelected = item.id === 'home';
        const itemClasses = cn(
          'relative w-full flex items-center rounded-xl text-sm font-medium transition-all duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          collapsed ? 'justify-center p-3' : 'gap-3 px-3.5 py-2.5',
          isSelected
            ? 'bg-sidebar-foreground/15 border border-sidebar-foreground/45 text-sidebar-foreground shadow-xs font-semibold'
            : 'border border-transparent text-sidebar-foreground/85 hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground',
        );

        const renderContent = () => (
          <>
            <Icon
              className={cn('w-5 h-5 shrink-0', isSelected && 'text-highlight')}
              aria-hidden="true"
            />
            {!collapsed && (
              <span className="flex flex-1 items-center justify-between gap-2 min-w-0 animate-in fade-in duration-200">
                <span className="truncate">{item.label}</span>
                {item.id === 'patients' && (
                  <span className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-sidebar-foreground/20 px-1.5 text-[10px] font-bold text-sidebar-foreground tabular-nums">
                    {patients.length}
                  </span>
                )}
              </span>
            )}
          </>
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
              {renderContent()}
            </Link>
          );
        }

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setIsMobileMenuOpen(false)}
            title={collapsed ? item.label : undefined}
            className={itemClasses}
          >
            {renderContent()}
          </button>
        );
      })}
    </nav>
  );

  const renderSidebarCards = (collapsed: boolean) => (
    <div>
      {!collapsed && user && !user.mfaEnabled && (
        <div className="rounded-2xl bg-sidebar-card border border-sidebar-card-border p-4 space-y-2.5 shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-highlight" aria-hidden="true" />
            <h4 className="font-bold text-xs text-sidebar-foreground">Proteção extra</h4>
          </div>
          <p className="text-[11px] leading-relaxed text-sidebar-muted">
            Ative a verificação em duas etapas (TOTP) no aplicativo autenticador.
          </p>
          <Link
            to="/mfa/configurar"
            onClick={() => setIsMobileMenuOpen(false)}
            className="inline-flex w-full items-center justify-center py-2 px-3 rounded-xl bg-cta-light hover:bg-cta-light-hover text-cta-light-foreground font-bold text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Configurar autenticação em 2 etapas (MFA)
          </Link>
        </div>
      )}
      <TeraSidebarFooter collapsed={collapsed} />
    </div>
  );

  const renderPatientsGrid = () => {
    if (patientsQuery.isLoading) {
      return (
        <div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          aria-busy="true"
        >
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      );
    }

    if (patientsQuery.isError) {
      return (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3 w-full">
            <span>Não foi possível carregar sua carteira de pacientes neste momento.</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void patientsQuery.refetch()}
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      );
    }

    if (patients.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card-patient p-10 text-center shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Users className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1 max-w-md">
            <h3 className="text-base font-bold text-foreground">
              Nenhum paciente cadastrado ainda
            </h3>
            <p className="text-xs text-muted-foreground">
              Cadastre seu primeiro paciente para gerar as credenciais de acesso e acompanhar os
              últimos logins.
            </p>
          </div>
          <Button
            type="button"
            variant="gamified"
            size="sm"
            onClick={handleOpenCreateModal}
            className="rounded-xl mt-1 inline-flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>Cadastrar pacientes</span>
          </Button>
        </div>
      );
    }

    if (filteredPatients.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card-patient p-10 text-center shadow-xs">
          <Users className="w-8 h-8 text-muted-foreground" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-foreground">Nenhum paciente encontrado</h3>
            <p className="text-xs text-muted-foreground">
              Tente buscar por outro nome ou limpe o filtro de pesquisa.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setSearchQuery('')}
            className="rounded-xl"
          >
            Limpar busca
          </Button>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredPatients.map((patient, index) => {
          const isSelected = selectedPatient?.id === patient.id;
          const planStatusLabel = patient.activePlanStatus
            ? PLAN_STATUS_LABELS[patient.activePlanStatus]
            : 'Sem plano';

          return (
            <article
              key={patient.id}
              style={{ animationDelay: `${index * 50}ms` }}
              className={cn(
                'animate-stagger-in bg-patient-dark text-patient-dark-foreground rounded-2xl border p-5 flex flex-col justify-between gap-4 shadow-lg hover:-translate-y-0.5 hover:shadow-xl transition-all duration-200',
                isSelected
                  ? 'border-highlight ring-2 ring-highlight/50'
                  : 'border-patient-dark-foreground/10 hover:border-highlight/40',
              )}
            >
              <div className="space-y-3.5">
                {/* Topo: Avatar + Nome + Ações rápidas */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-light/25 text-patient-dark-foreground font-extrabold text-sm ring-2 ring-brand-light/50">
                      <span aria-hidden="true">{getPatientInitials(patient.name)}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="font-extrabold text-sm uppercase tracking-tight text-patient-dark-foreground leading-tight truncate">
                          {patient.name}
                        </h3>
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-highlight px-2 py-0.5 text-[10px] font-bold text-highlight-foreground shrink-0">
                            Selecionado
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-patient-dark-muted mt-0.5 font-medium">
                        {formatPatientAgeLabel(patient.birthDate)} • {patient.ageGroup}
                      </p>
                      <span className="inline-block mt-1.5 text-[10px] px-2.5 py-0.5 rounded-full bg-patient-dark-foreground/15 border border-patient-dark-foreground/15 text-patient-dark-foreground font-semibold">
                        Plano {planStatusLabel}
                      </span>
                    </div>
                  </div>

                  {/* Ícones-botões: Editar, Histórico de acessos, Excluir */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(patient)}
                      aria-label={`Editar ${patient.name}`}
                      title="Editar informações"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-patient-dark-foreground/15 bg-patient-dark-surface/60 text-patient-dark-muted hover:bg-patient-dark-foreground/15 hover:text-patient-dark-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistoryPatient(patient)}
                      aria-label={`Ver histórico de acessos de ${patient.name}`}
                      title="Ver histórico de acessos"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-patient-dark-foreground/15 bg-patient-dark-surface/60 text-patient-dark-muted hover:bg-patient-dark-foreground/15 hover:text-highlight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingPatient(patient)}
                      aria-label={`Excluir ${patient.name}`}
                      title="Excluir paciente"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-patient-dark-foreground/15 bg-patient-dark-surface/60 text-patient-dark-muted hover:border-destructive/50 hover:bg-destructive/20 hover:text-destructive-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* E-mail */}
                <div className="flex items-center gap-2 rounded-xl bg-patient-dark-surface/75 px-3.5 py-2.5 border border-patient-dark-foreground/10 min-w-0">
                  <Mail className="w-3.5 h-3.5 text-patient-dark-muted shrink-0" aria-hidden="true" />
                  <span className="truncate font-mono text-[11px] text-patient-dark-foreground/95">
                    {patient.email}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {/* Último login */}
                <div className="flex items-center justify-between gap-2 rounded-xl bg-patient-dark-surface/75 px-3.5 py-2.5 border border-patient-dark-foreground/10">
                  <div className="flex items-center gap-2 min-w-0">
                    {patient.lastLoginAt ? (
                      <LogIn className="h-4 w-4 shrink-0 text-highlight" aria-hidden="true" />
                    ) : (
                      <Clock className="h-4 w-4 shrink-0 text-patient-dark-muted" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-patient-dark-muted">
                        Último login
                      </span>
                      <span className="block truncate text-xs font-bold text-patient-dark-foreground tabular-nums">
                        {formatPatientLastLogin(patient.lastLoginAt)}
                      </span>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-patient-dark-foreground/15 border border-patient-dark-foreground/10 px-2.5 py-0.5 text-[10px] font-semibold text-patient-dark-foreground">
                    <Gamepad2 className="h-3 w-3 text-highlight" aria-hidden="true" />
                    {patient.releasedGames.length}{' '}
                    {patient.releasedGames.length === 1 ? 'jogo' : 'jogos'}
                  </span>
                </div>

                {/* Botão selecionar/desmarcar paciente */}
                <div className="pt-1">
                  {isSelected ? (
                    <button
                      type="button"
                      onClick={() => handleToggleSelectPatient(patient)}
                      className="w-full h-10 rounded-xl bg-highlight/20 hover:bg-highlight/30 border border-highlight/60 text-patient-dark-foreground text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <UserCheck className="w-4 h-4 text-highlight" aria-hidden="true" />
                      <span>Desmarcar paciente</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleToggleSelectPatient(patient)}
                      className="w-full h-10 rounded-xl bg-cta-light hover:bg-cta-light-hover text-cta-light-foreground text-xs font-bold shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <UserCheck className="w-4 h-4 text-cta-light-icon" aria-hidden="true" />
                      <span>Selecionar paciente</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans antialiased">
      <AppTopbar
        homeTo="/dashboard"
        subtitle="Plataforma Multidisciplinar • Atendimento Integrado"
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Buscar paciente..."
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        rightSlot={
          <button
            type="button"
            onClick={() => toast.info('Nenhuma notificação pendente.')}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-topbar-foreground/20 bg-topbar-foreground/10 text-topbar-foreground hover:bg-topbar-foreground/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Notificações"
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            <span
              className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-highlight ring-2 ring-topbar"
              aria-hidden="true"
            />
          </button>
        }
      />

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden bg-surface-dark/60 backdrop-blur-xs"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-tera-shell text-sidebar-foreground border-r border-sidebar-border flex flex-col justify-between p-5 shadow-2xl"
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
                  className="p-1.5 rounded-lg border border-sidebar-foreground/20 bg-sidebar-foreground/10 text-sidebar-foreground/80 hover:text-sidebar-foreground transition-colors"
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
            'bg-tera-shell text-sidebar-foreground border-r border-sidebar-border shadow-md flex-col justify-between shrink-0 hidden md:flex transition-all duration-300 ease-in-out',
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
                className="p-1.5 rounded-lg border border-sidebar-foreground/20 bg-sidebar-foreground/10 text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-foreground/20 transition-colors shrink-0 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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

        <main className="flex-1 flex flex-col p-6 lg:p-10 space-y-6 overflow-y-auto">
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

          {/* Banner de boas-vindas (Hero High-End Tera) */}
          <section
            aria-label="Boas-vindas"
            className="relative overflow-hidden rounded-[20px] bg-tera-hero border border-topbar-foreground/15 p-6 sm:p-8 text-primary-foreground shadow-lg"
          >
            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3 max-w-2xl z-10">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cta-light px-3.5 py-1 text-xs font-bold text-cta-light-foreground shadow-xs">
                  <Sparkles className="h-3.5 w-3.5 text-cta-light-icon" aria-hidden="true" />
                  Painel Terapêutico Integrado
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-topbar-foreground">
                  Bem-vindo(a), {firstName}!
                </h1>
                <p className="text-sm text-topbar-foreground/85 leading-relaxed">
                  Acompanhe seus pacientes, prescreva jogos e exercícios para casa, acompanhe o
                  progresso e fortaleça vínculos.
                </p>

                {/* 3 badges informativos translúcidos */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-topbar-foreground/20 bg-topbar-foreground/15 px-3 py-1 text-xs font-semibold text-topbar-foreground tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-highlight" aria-hidden="true" />
                    {streakDays} {streakDays === 1 ? 'dia seguido' : 'dias seguidos'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-topbar-foreground/20 bg-topbar-foreground/15 px-3 py-1 text-xs font-semibold text-topbar-foreground tabular-nums">
                    <Star className="h-3.5 w-3.5 text-highlight" aria-hidden="true" />
                    {activePatientsCount} {activePatientsCount === 1 ? 'Ativo' : 'Ativos'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-topbar-foreground/20 bg-topbar-foreground/15 px-3 py-1 text-xs font-semibold text-topbar-foreground tabular-nums">
                    <Gamepad2 className="h-3.5 w-3.5 text-highlight" aria-hidden="true" />
                    {gamesCount}{' '}
                    {gamesCount === 1 ? 'Jogo / Atividade' : 'Jogos / Atividades'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0 z-10">
                <div className="hidden xl:flex h-36 items-center">
                  <HeroIllustration />
                </div>
                <button
                  type="button"
                  onClick={handleOpenCreateModal}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-cta-light hover:bg-cta-light-hover text-cta-light-foreground font-bold text-sm px-5 shadow-md transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                >
                  <UserPlus className="h-4 w-4 text-cta-light-icon" aria-hidden="true" />
                  <span>Cadastrar pacientes</span>
                </button>
              </div>
            </div>
          </section>

          {/* Apenas os cartões dos pacientes */}
          <section aria-label="Pacientes">{renderPatientsGrid()}</section>
        </main>
      </div>

      {/* Modal de Cadastro / Edição */}
      <PatientModal
        isOpen={isPatientModalOpen}
        onClose={handleClosePatientModal}
        initialPatient={editingPatient}
        onUpdated={handlePatientUpdated}
      />

      {/* Modal de Histórico de Acessos do Paciente */}
      <PatientAccessHistoryModal
        patient={historyPatient}
        onClose={() => setHistoryPatient(null)}
        onOpenFullHistory={handleOpenFullHistory}
      />

      {/* Modal de Confirmação de Exclusão */}
      {deletingPatient && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface-dark/60 p-4 backdrop-blur-xs"
          onClick={() => {
            if (!deletePatientMutation.isPending) setDeletingPatient(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-patient-modal-title"
            className="animate-modal-in w-full max-w-md rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-xl space-y-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 id="delete-patient-modal-title" className="text-base font-bold text-foreground">
                  Excluir paciente
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Tem certeza que deseja excluir{' '}
                  <strong className="text-foreground">{deletingPatient.name}</strong>? O acesso e o
                  plano terapêutico ativo deste paciente serão desativados.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={deletePatientMutation.isPending}
                onClick={() => setDeletingPatient(null)}
                className="rounded-xl"
              >
                Cancelar
              </Button>
              <button
                type="button"
                disabled={deletePatientMutation.isPending}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl bg-destructive px-4 text-xs font-bold text-destructive-foreground hover:bg-destructive/90 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {deletePatientMutation.isPending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Excluindo...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Excluir</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
