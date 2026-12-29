import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileBarChart2,
  Gamepad2,
  RotateCcw,
  SlidersHorizontal,
  Target,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useClinicalContext } from '@/features/patients/context/clinical-context';
import { usePatients } from '@/features/patients/hooks/use-patients';
import { formatPatientAgeLabel, formatPatientLastLogin } from '@/features/patients/types';
import { useVoiceTmfHistory } from '@/features/voice-tmf/hooks/use-voice-tmf';
import { useGamesCatalog } from '../hooks/use-games-catalog';
import { useGameHistory } from '../hooks/use-game-history';
import { GamesAppShell } from '../components/games-app-shell';
import { PatientReportExpandedContent } from '../components/patient-report-row';
import {
  AreaTrendChart,
  CapacityImprovementChart,
  HitsErrorsChart,
} from '../components/patient-development-charts';
import {
  buildPatientDevelopmentSummary,
  type ReportKindFilter,
  type ReportPeriodFilter,
} from '../utils/reports-grouping';

const KIND_FILTER_OPTIONS: readonly { value: ReportKindFilter; label: string }[] = [
  { value: 'all', label: 'Ambos' },
  { value: 'jogo', label: 'Jogos' },
  { value: 'exercicio', label: 'Exercícios' },
];

const PERIOD_FILTER_OPTIONS: readonly { value: ReportPeriodFilter; label: string }[] = [
  { value: 'all', label: 'Todo o período' },
  { value: '7', label: 'Últimos 7 dias' },
  { value: '30', label: 'Últimos 30 dias' },
  { value: '90', label: 'Últimos 90 dias' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return (parts[0] ?? 'P').slice(0, 2).toUpperCase();
  return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
}

export function GameHistoryPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const userRole = session?.user.role;
  const canManagePatients = userRole === 'PROFISSIONAL' || userRole === 'AUTONOMO';

  const { selectedPatient, selectPatient, clearPatient } = useClinicalContext();
  const patientsQuery = usePatients(canManagePatients);
  const catalogQuery = useGamesCatalog();

  const [kindFilter, setKindFilter] = useState<ReportKindFilter>('all');
  const [activityKey, setActivityKey] = useState('');
  const [period, setPeriod] = useState<ReportPeriodFilter>('all');

  const patients = useMemo(() => patientsQuery.data?.items ?? [], [patientsQuery.data?.items]);
  const catalogGames = useMemo(() => catalogQuery.data?.items ?? [], [catalogQuery.data?.items]);

  const activePatientRecord = useMemo(() => {
    if (!canManagePatients || !selectedPatient) return null;
    return patients.find((patient) => patient.id === selectedPatient.id) ?? null;
  }, [canManagePatients, patients, selectedPatient]);

  const shouldLoadReportData = !canManagePatients || Boolean(selectedPatient);
  const reportPatientId = canManagePatients ? selectedPatient?.id : undefined;

  const gameHistoryQuery = useGameHistory(reportPatientId, 50, shouldLoadReportData);
  const tmfHistoryQuery = useVoiceTmfHistory(reportPatientId, 50, shouldLoadReportData);

  const developmentSummary = useMemo(
    () =>
      buildPatientDevelopmentSummary(
        gameHistoryQuery.data?.items ?? [],
        tmfHistoryQuery.data?.items ?? [],
        { period, kindFilter, activityKey },
      ),
    [gameHistoryQuery.data?.items, tmfHistoryQuery.data?.items, period, kindFilter, activityKey],
  );

  const activityOptions = useMemo(() => {
    const items: { value: string; label: string; kind: 'jogo' | 'exercicio' }[] = [
      ...catalogGames.map((game) => ({
        value: game.slug,
        label: `${game.name} (Jogo)`,
        kind: 'jogo' as const,
      })),
      {
        value: 'voice-tmf',
        label: 'Tempo Máximo de Fonação (Exercício)',
        kind: 'exercicio' as const,
      },
    ];

    if (kindFilter === 'all') return items;
    return items.filter((item) => item.kind === kindFilter);
  }, [catalogGames, kindFilter]);

  const hasActiveFilters = kindFilter !== 'all' || activityKey !== '' || period !== 'all';

  const handleClearFilters = () => {
    setKindFilter('all');
    setActivityKey('');
    setPeriod('all');
  };

  const trendDeltaText =
    developmentSummary.capacityDelta > 0
      ? `+${developmentSummary.capacityDelta}%`
      : `${developmentSummary.capacityDelta}%`;

  const TrendIcon =
    developmentSummary.overallTrend === 'evolucao'
      ? ArrowUpRight
      : developmentSummary.overallTrend === 'regressao'
        ? ArrowDownRight
        : ArrowRight;

  const trendLabel =
    developmentSummary.overallTrend === 'evolucao'
      ? 'Evolução'
      : developmentSummary.overallTrend === 'regressao'
        ? 'Regressão'
        : 'Estável';

  const isLoadingReport =
    shouldLoadReportData && (gameHistoryQuery.isLoading || tmfHistoryQuery.isLoading);
  const isReportError =
    shouldLoadReportData && gameHistoryQuery.isError && tmfHistoryQuery.isError;

  return (
    <GamesAppShell>
      <div className="space-y-6">
        {/* Barra de Filtros */}
        <section
          aria-label="Filtros do relatório"
          className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-12 lg:items-end">
            {canManagePatients && (
              <div className="space-y-1.5 lg:col-span-4">
                <label
                  htmlFor="report-patient-filter"
                  className="flex items-center gap-1.5 text-xs font-semibold text-report-ink"
                >
                  <UserCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Paciente</span>
                </label>
                <select
                  id="report-patient-filter"
                  aria-label="Filtrar por paciente"
                  value={selectedPatient?.id ?? ''}
                  disabled={patientsQuery.isLoading}
                  onChange={(event) => {
                    const nextId = event.target.value;
                    if (!nextId) {
                      clearPatient();
                      return;
                    }
                    const chosen = patients.find((item) => item.id === nextId);
                    if (chosen) {
                      selectPatient({
                        id: chosen.id,
                        name: chosen.name,
                        ageGroup: chosen.ageGroup,
                      });
                    }
                  }}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-report-ink focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                >
                  <option value="">
                    {patientsQuery.isLoading
                      ? 'Carregando pacientes...'
                      : 'Selecione um paciente...'}
                  </option>
                  {patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.name} ({patient.ageGroup})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Tipo */}
            <div className={cn('space-y-1.5', canManagePatients ? 'lg:col-span-3' : 'lg:col-span-4')}>
              <span className="block text-xs font-semibold text-report-ink">Tipo</span>
              <div
                role="group"
                aria-label="Filtrar por tipo de atividade"
                className="inline-flex h-10 w-full items-center rounded-xl border border-border bg-background p-1"
              >
                {KIND_FILTER_OPTIONS.map((option) => {
                  const isActive = kindFilter === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        setKindFilter(option.value);
                        setActivityKey('');
                      }}
                      className={cn(
                        'flex-1 h-full rounded-lg px-2 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                        isActive
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-report-gray hover:text-report-ink',
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Jogo ou exercício específico */}
            <div className={cn('space-y-1.5', canManagePatients ? 'lg:col-span-3' : 'lg:col-span-4')}>
              <label
                htmlFor="report-activity-filter"
                className="flex items-center gap-1.5 text-xs font-semibold text-report-ink"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Área / Jogo / Exercício</span>
              </label>
              <select
                id="report-activity-filter"
                aria-label="Filtrar por jogo ou exercício"
                value={activityKey}
                onChange={(event) => setActivityKey(event.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-report-ink focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Todas as áreas</option>
                {activityOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Período */}
            <div className={cn('space-y-1.5', canManagePatients ? 'lg:col-span-2' : 'lg:col-span-4')}>
              <label
                htmlFor="report-period-filter"
                className="block text-xs font-semibold text-report-ink"
              >
                Período
              </label>
              <select
                id="report-period-filter"
                aria-label="Filtrar por período"
                value={period}
                onChange={(event) => setPeriod(event.target.value as ReportPeriodFilter)}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-report-ink focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                {PERIOD_FILTER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="flex justify-end pt-2 border-t border-border/50">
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
            </div>
          )}
        </section>

        {/* Estado: terapeuta sem paciente filtrado */}
        {canManagePatients && !selectedPatient ? (
          patientsQuery.isError ? (
            <Alert variant="destructive">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm">
                  Não foi possível carregar a lista de pacientes para o relatório.
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void patientsQuery.refetch()}
                >
                  <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Tentar novamente
                </Button>
              </div>
            </Alert>
          ) : patientsQuery.isLoading ? (
            <Skeleton className="h-56 w-full rounded-2xl" />
          ) : patients.length === 0 ? (
            <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-10 text-center shadow-xs">
              <Users className="h-10 w-10 text-report-gray" aria-hidden="true" />
              <h2 className="text-lg font-bold text-report-ink">
                Nenhum paciente cadastrado ainda
              </h2>
              <p className="max-w-md text-sm text-report-gray">
                Cadastre um paciente para visualizar os gráficos de acertos, erros e evolução clínica.
              </p>
            </section>
          ) : (
            <section className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card p-10 text-center shadow-xs">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-patient-ice text-primary border border-patient-ice-border">
                <FileBarChart2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1 max-w-md">
                <h2 className="text-lg font-bold text-report-ink">
                  Selecione um paciente para visualizar o relatório
                </h2>
                <p className="text-sm text-report-gray">
                  O painel exibe apenas o paciente filtrado, com leitura rápida de acertos, erros,
                  melhora na capacidade e evolução ou regressão por área.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {patients.slice(0, 8).map((patient) => (
                  <button
                    key={patient.id}
                    type="button"
                    onClick={() =>
                      selectPatient({
                        id: patient.id,
                        name: patient.name,
                        ageGroup: patient.ageGroup,
                      })
                    }
                    className="inline-flex h-9 items-center gap-2 rounded-full border border-patient-ice-border bg-patient-ice px-3.5 text-xs font-semibold text-patient-ice-foreground hover:border-primary hover:bg-accent transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <UserCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>{patient.name}</span>
                  </button>
                ))}
              </div>
            </section>
          )
        ) : (
          <div className="space-y-6">
            {/* Cabeçalho compacto do paciente filtrado */}
            {canManagePatients && selectedPatient && (
              <section
                aria-label={`Paciente filtrado: ${selectedPatient.name}`}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-patient-ice-border bg-patient-ice p-4 sm:p-5 shadow-xs"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-pastel-blue text-pastel-blue-foreground font-extrabold text-sm ring-2 ring-card">
                    <span aria-hidden="true">{getInitials(selectedPatient.name)}</span>
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h2 className="text-base sm:text-lg font-bold text-report-ink truncate">
                      {selectedPatient.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-report-gray">
                      <span>
                        {activePatientRecord
                          ? `${formatPatientAgeLabel(activePatientRecord.birthDate)} • ${activePatientRecord.ageGroup}`
                          : selectedPatient.ageGroup}
                      </span>
                      {activePatientRecord && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatPatientLastLogin(activePatientRecord.lastLoginAt)}
                        </span>
                      )}
                    </div>
                    {activePatientRecord && activePatientRecord.releasedGames.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {activePatientRecord.releasedGames.map((game) => (
                          <span
                            key={game.id}
                            className="inline-flex items-center gap-1 rounded-full bg-card border border-patient-ice-border px-2 py-0.5 text-[10px] font-semibold text-report-ink"
                          >
                            <Gamepad2 className="h-3 w-3 text-primary" aria-hidden="true" />
                            {game.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => navigate('/calendario')}
                  className="rounded-xl bg-warm-amber hover:bg-warm-amber-hover text-warm-amber-foreground font-bold shadow-xs"
                >
                  <CalendarDays className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Ver calendário
                </Button>
              </section>
            )}

            {isLoadingReport ? (
              <div className="space-y-4" aria-busy="true">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Skeleton className="h-24 rounded-2xl" />
                  <Skeleton className="h-24 rounded-2xl" />
                  <Skeleton className="h-24 rounded-2xl" />
                  <Skeleton className="h-24 rounded-2xl" />
                </div>
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <Skeleton className="h-64 rounded-2xl" />
                  <Skeleton className="h-64 rounded-2xl" />
                </div>
              </div>
            ) : isReportError ? (
              <Alert variant="destructive">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm">
                    Não foi possível carregar os dados clínicos deste paciente no momento.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      void gameHistoryQuery.refetch();
                      void tmfHistoryQuery.refetch();
                    }}
                  >
                    <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    Tentar novamente
                  </Button>
                </div>
              </Alert>
            ) : (
              <>
                {/* 4 KPIs de leitura clínica rápida */}
                <section
                  aria-label="Indicadores de desenvolvimento"
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
                >
                  <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pastel-blue text-pastel-blue-foreground">
                      <Target className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-report-gray">
                        Taxa de acerto
                      </p>
                      <p className="text-2xl font-extrabold text-report-ink tabular-nums">
                        {developmentSummary.overallAccuracy}%
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pastel-peach text-pastel-peach-foreground">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-report-gray">
                        Acertos × Erros
                      </p>
                      <p className="text-base font-extrabold text-report-ink tabular-nums">
                        <span className="text-primary">{developmentSummary.totalHits}</span>
                        {' / '}
                        <span className="text-warm-coral-strong">
                          {developmentSummary.totalErrors}
                        </span>
                      </p>
                      <p className="text-[11px] text-report-gray">acertos • erros</p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center gap-3.5">
                    <div
                      className={cn(
                        'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                        developmentSummary.overallTrend === 'regressao'
                          ? 'bg-pastel-rose text-pastel-rose-foreground'
                          : developmentSummary.overallTrend === 'evolucao'
                            ? 'bg-pastel-mint text-pastel-mint-foreground'
                            : 'bg-report-gray-subtle text-report-ink',
                      )}
                    >
                      <TrendIcon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-report-gray">
                        Melhora na capacidade
                      </p>
                      <p className="text-2xl font-extrabold text-report-ink tabular-nums">
                        {trendDeltaText}
                      </p>
                      <p className="text-[11px] font-semibold text-report-gray">{trendLabel}</p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-report-gray-subtle text-report-ink">
                      <Activity className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-report-gray">
                        Sessões no período
                      </p>
                      <p className="text-2xl font-extrabold text-report-ink tabular-nums">
                        {developmentSummary.totalSessions}
                      </p>
                      <p className="text-[11px] text-report-gray">
                        {developmentSummary.areaProgress.length}{' '}
                        {developmentSummary.areaProgress.length === 1 ? 'área' : 'áreas'}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Gráficos de leitura clínica rápida */}
                <section aria-label="Gráficos de desenvolvimento" className="space-y-5">
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    <HitsErrorsChart points={developmentSummary.hitErrorPoints} />
                    <CapacityImprovementChart
                      points={developmentSummary.capacityPoints}
                      baselineScore={developmentSummary.baselineScore}
                      latestScore={developmentSummary.latestScore}
                      delta={developmentSummary.capacityDelta}
                      trend={developmentSummary.overallTrend}
                    />
                  </div>
                  <AreaTrendChart areas={developmentSummary.areaProgress} />
                </section>

                {/* Detalhamento agrupado por jogo / exercício */}
                <section aria-label="Detalhamento por jogo e exercício" className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.12em] text-report-ink">
                    <TrendingUp className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span>Detalhamento por jogo e exercício</span>
                  </h3>
                  <PatientReportExpandedContent
                    patientId={reportPatientId}
                    period={period}
                    kindFilter={kindFilter}
                    activityKey={activityKey}
                  />
                </section>
              </>
            )}
          </div>
        )}
      </div>
    </GamesAppShell>
  );
}
