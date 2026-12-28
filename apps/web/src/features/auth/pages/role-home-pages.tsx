import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  FileBarChart2,
  Gamepad2,
  History,
  Home,
  LayoutGrid,
  RotateCcw,
  Shield,
  Users,
} from 'lucide-react';
import type { GameThemeVariant } from '@fono/shared';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { GameCard, type GameCategoryTheme } from '@/components/ui/game-card';
import { Skeleton } from '@/components/ui/skeleton';
import { resolveGameMediaUrl } from '@/lib/media-url';
import { useGamesCatalog } from '@/features/games/hooks/use-games-catalog';
import { useGameHistory } from '@/features/games/hooks/use-game-history';
import { buildGameCardProgress } from '@/features/games/utils/patient-progress';
import { usePatients } from '@/features/patients/hooks/use-patients';
import { RoleHomeShell } from '../components/role-home-shell';

const GAME_THEME_MAP: Record<GameThemeVariant, GameCategoryTheme> = {
  ROSE: 'rose',
  EMERALD: 'emerald',
  PURPLE: 'purple',
  BLUE: 'blue',
  AMBER: 'amber',
};

export function AdminHomePage() {
  return (
    <RoleHomeShell
      roleLabel="Gestão do Sistema"
      pageTitle="Painel Administrativo"
      pageSubtitle="Gerenciamento global de conteúdos terapêuticos, profissionais e segurança clínica."
      navItems={[
        { id: 'overview', label: 'Visão Geral', icon: Home },
        { id: 'games', label: 'Jogos', icon: Gamepad2, to: '/jogos' },
        { id: 'professionals', label: 'Profissionais', icon: Users },
        { id: 'catalog', label: 'Conteúdos Base', icon: LayoutGrid },
        { id: 'security', label: 'Segurança e MFA', icon: Shield },
      ]}
    >
      <section aria-label="Resumo administrativo" className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-game-purple-subtle text-game-purple-foreground flex items-center justify-center">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-card-foreground">Contas de Profissionais</h2>
          <p className="text-sm text-muted-foreground">
            Controle de fonoaudiólogos cadastrados, permissões clínicas e suporte a redefinição de
            MFA TOTP.
          </p>
        </div>

        <div className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-game-blue-subtle text-game-blue-foreground flex items-center justify-center">
            <LayoutGrid className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-card-foreground">Catálogo Terapêutico</h2>
          <p className="text-sm text-muted-foreground">
            Áreas terapêuticas, habilidades fonoaudiológicas e atividades gamificadas disponíveis na
            plataforma.
          </p>
        </div>

        <div className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-game-emerald-subtle text-game-emerald-foreground flex items-center justify-center">
            <Shield className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-card-foreground">Sessão Protegida com MFA</h2>
          <p className="text-sm text-muted-foreground">
            Autenticação multifator TOTP verificada e timeout automático de 30 minutos ativo em todas
            as abas.
          </p>
        </div>
      </section>
    </RoleHomeShell>
  );
}

export function ProfissionalHomePage() {
  const patientsQuery = usePatients(true);
  const patientsCount = patientsQuery.data?.items.length;

  return (
    <RoleHomeShell
      pageTitle="Painel do Fonoaudiólogo"
      pageSubtitle="Acompanhe seus pacientes, prescreva planos terapêuticos e acesse atividades clínicas."
      navItems={[
        { id: 'overview', label: 'Painel Inicial', icon: Home, to: '/profissional' },
        {
          id: 'patients',
          label: 'Pacientes',
          icon: Users,
          to: '/pacientes',
          ...(typeof patientsCount === 'number' ? { badge: patientsCount } : {}),
        },
        { id: 'games', label: 'Jogos & Exercícios', icon: Gamepad2, to: '/jogos' },
        { id: 'calendar', label: 'Calendário', icon: CalendarDays, to: '/calendario' },
        {
          id: 'history',
          label: 'Relatórios / Dashboard',
          icon: FileBarChart2,
          to: '/jogos/historico',
        },
      ]}
    >
      <section aria-label="Resumo clínico" className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-game-rose-subtle text-game-rose-foreground flex items-center justify-center">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-card-foreground">Carteira de Pacientes</h2>
          <p className="text-sm text-muted-foreground">
            Gerencie seus pacientes com isolamento completo de prontuários e credenciais de primeiro
            acesso.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link
              to="/pacientes"
              className="inline-flex h-9 items-center justify-center rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Users className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Gerenciar pacientes
            </Link>
          </div>
        </div>

        <div className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-game-amber-subtle text-game-amber-foreground flex items-center justify-center">
            <ClipboardList className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-card-foreground">Catálogo &amp; Jogos Clínicos</h2>
          <p className="text-sm text-muted-foreground">
            Execute jogos no modo teste ou selecione um paciente para gravar diretamente no prontuário.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link
              to="/jogos"
              className="inline-flex h-9 items-center justify-center rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Gamepad2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Abrir catálogo
            </Link>
            <Link
              to="/jogos/historico"
              className="inline-flex h-9 items-center justify-center rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-card focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <History className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Histórico
            </Link>
          </div>
        </div>

        <div className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-game-emerald-subtle text-game-emerald-foreground flex items-center justify-center">
            <Shield className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-card-foreground">Acesso Clínico Verificado</h2>
          <p className="text-sm text-muted-foreground">
            MFA TOTP ativo e encerramento sincronizado de sessão para proteção em computadores da
            clínica.
          </p>
        </div>
      </section>
    </RoleHomeShell>
  );
}

export function PacienteHomePage() {
  const navigate = useNavigate();
  const catalogQuery = useGamesCatalog();
  const historyQuery = useGameHistory(undefined, 50, true);
  const games = catalogQuery.data?.items ?? [];
  const gameSessions = historyQuery.data?.items ?? [];

  return (
    <RoleHomeShell
      roleLabel="Meu Plano"
      pageTitle="Minhas Atividades"
      pageSubtitle="Jogos fonoaudiológicos liberados no seu plano terapêutico."
      showOptionalMfaAction
      navItems={[
        { id: 'overview', label: 'Jogos', icon: Gamepad2, to: '/jogos' },
        { id: 'calendar', label: 'Calendário', icon: CalendarDays, to: '/calendario' },
        { id: 'lessons', label: 'Plano Terapêutico', icon: BookOpen, to: '/paciente' },
      ]}
    >
      <section aria-label="Jogos liberados no plano terapêutico" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-foreground">Jogos Liberados</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Complete os exercícios indicados pelo seu fonoaudiólogo para acompanhar sua evolução.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/jogos"
              className="inline-flex h-9 items-center justify-center rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Gamepad2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Ver minhas atividades
            </Link>
            <Link
              to="/calendario"
              className="inline-flex h-9 items-center justify-center rounded-xl border border-warm-peach-border bg-warm-peach px-3 text-sm font-semibold text-warm-peach-foreground transition-colors hover:bg-warm-amber-subtle focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CalendarDays className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Meu Calendário
            </Link>
            <Link
              to="/jogos/historico"
              className="inline-flex h-9 items-center justify-center rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-card focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <History className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Meu histórico
            </Link>
          </div>
        </div>

        {catalogQuery.isLoading ? (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6"
            aria-busy="true"
            aria-label="Carregando jogos liberados"
          >
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        ) : catalogQuery.isError ? (
          <Alert variant="destructive">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">
                Não foi possível carregar os jogos liberados no seu plano terapêutico.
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
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-10 text-center">
            <Gamepad2 className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
            <h3 className="text-lg font-bold text-foreground">Nenhum jogo liberado no momento</h3>
            <p className="max-w-md text-sm text-muted-foreground">
              Seu fonoaudiólogo ainda não liberou jogos no seu plano terapêutico ativo. Assim que um
              jogo for prescrito, ele aparecerá aqui.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
            {games.map((game) => (
              <GameCard
                key={game.id}
                id={game.id}
                title={game.name}
                category={game.categoryLabel}
                itemsCount={game.levelsCount}
                unitLabel={game.levelsCount === 1 ? 'Nível' : 'Níveis'}
                kindBadge="Jogo"
                progress={buildGameCardProgress(game.id, game.levelsCount, gameSessions, 'Minha evolução')}
                theme={GAME_THEME_MAP[game.theme]}
                {...(game.coverImagePath
                  ? { imageUrl: resolveGameMediaUrl(game.coverImagePath) }
                  : {})}
                imageAlt={`Capa do jogo ${game.name}`}
                onPlay={() => navigate(`/jogos/${game.slug}`)}
              />
            ))}
          </div>
        )}
      </section>
    </RoleHomeShell>
  );
}
