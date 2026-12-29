import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  FileBarChart2,
  ListChecks,
  RotateCcw,
  SlidersHorizontal,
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
import { formatPatientAgeLabel } from '@/features/patients/types';
import { useVoiceTmfHistory } from '@/features/voice-tmf/hooks/use-voice-tmf';
import { useGamesCatalog } from '../hooks/use-games-catalog';
import { useGameHistory } from '../hooks/use-game-history';
import { GamesAppShell } from '../components/games-app-shell';
import { StandardizedActivityList } from '../components/standardized-activity-list';
import {
  buildStandardizedReportList,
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

  const activePatientBirthDate = activePatientRecord?.birthDate ?? selectedPatient?.birthDate;

  const shouldLoadReportData = !canManagePatients || Boolean(selectedPatient);
  const reportPatientId = canManagePatients ? selectedPatient?.id : undefined;

  const gameHistoryQuery = useGameHistory(reportPatientId, 50, shouldLoadReportData);
  const tmfHistoryQuery = useVoiceTmfHistory(reportPatientId, 50, shouldLoadReportData);

  const reportItems = useMemo(
    () =>
      buildStandardizedReportList(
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
                  className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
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
                        birthDate: chosen.birthDate,
                      });
                    }
                  }}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                >
                  <option value="">
                    {patientsQuery.isLoading
                      ? 'Carregando pacientes...'
                      : 'Selecione um paciente...'}
                  </option>
                  {patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.name} ({formatPatientAgeLabel(patient.birthDate)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Tipo */}
            <div className={cn('space-y-1.5', canManagePatients ? 'lg:col-span-3' : 'lg:col-span-4')}>
              <span className="block text-xs font-semibold text-foreground">Tipo</span>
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
                          : 'text-muted-foreground hover:text-foreground',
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
                className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Jogo / Exercício</span>
              </label>
              <select
                id="report-activity-filter"
                aria-label="Filtrar por jogo ou exercício"
                value={activityKey}
                onChange={(event) => setActivityKey(event.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Todos</option>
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
                className="block text-xs font-semibold text-foreground"
              >
                Período
              </label>
              <select
                id="report-period-filter"
                aria-label="Filtrar por período"
                value={period}
                onChange={(event) => setPeriod(event.target.value as ReportPeriodFilter)}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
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

        {/* Estado: terapeuta sem paciente selecionado */}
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
            <Skeleton className="h-48 w-full rounded-2xl" />
          ) : patients.length === 0 ? (
            <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-10 text-center shadow-xs">
              <Users className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
              <h2 className="text-lg font-bold text-foreground">
                Nenhum paciente cadastrado ainda
              </h2>
              <p className="max-w-md text-sm text-muted-foreground">
                Cadastre um paciente para visualizar a lista de jogos e exercícios realizados.
              </p>
            </section>
          ) : (
            <section className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card p-10 text-center shadow-xs">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-patient-ice text-primary border border-patient-ice-border">
                <FileBarChart2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1 max-w-md">
                <h2 className="text-lg font-bold text-foreground">
                  Selecione um paciente para visualizar o relatório
                </h2>
                <p className="text-sm text-muted-foreground">
                  A lista exibe apenas o paciente selecionado, com informações padronizadas de cada
                  jogo e exercício realizado.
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
                        birthDate: patient.birthDate,
                      })
                    }
                    className="inline-flex h-9 items-center gap-2 rounded-full border border-patient-ice-border bg-patient-ice px-3.5 text-xs font-semibold text-patient-ice-foreground hover:border-primary hover:bg-accent transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <UserCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>
                      {patient.name} • {formatPatientAgeLabel(patient.birthDate)}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )
        ) : (
          <div className="space-y-5">
            {/* Informações gerais do paciente: apenas nome e idade */}
            {canManagePatients && selectedPatient && (
              <section
                aria-label={`Paciente selecionado: ${selectedPatient.name}`}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-patient-ice-border bg-patient-ice p-4 sm:p-5 shadow-xs"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pastel-blue text-pastel-blue-foreground font-extrabold text-sm ring-2 ring-card">
                    <span aria-hidden="true">{getInitials(selectedPatient.name)}</span>
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-foreground truncate">
                      {selectedPatient.name}
                    </h2>
                    {activePatientBirthDate && (
                      <p className="text-xs font-medium text-patient-ice-muted">
                        {formatPatientAgeLabel(activePatientBirthDate)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-patient-ice-border bg-card px-3 py-1 text-xs font-semibold text-foreground tabular-nums">
                    <ListChecks className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    {reportItems.length} {reportItems.length === 1 ? 'registro' : 'registros'}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => navigate('/calendario')}
                    className="rounded-xl bg-warm-amber hover:bg-warm-amber-hover text-warm-amber-foreground font-bold shadow-xs"
                  >
                    <CalendarDays className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    Ver calendário
                  </Button>
                </div>
              </section>
            )}

            {isLoadingReport ? (
              <div className="space-y-3" aria-busy="true">
                <Skeleton className="h-20 w-full rounded-2xl" />
                <Skeleton className="h-20 w-full rounded-2xl" />
                <Skeleton className="h-20 w-full rounded-2xl" />
              </div>
            ) : isReportError ? (
              <Alert variant="destructive">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm">
                    Não foi possível carregar os registros deste paciente no momento.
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
            ) : reportItems.length === 0 ? (
              <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-10 text-center shadow-xs">
                <ListChecks className="h-9 w-9 text-muted-foreground" aria-hidden="true" />
                <h2 className="text-base font-bold text-foreground">
                  Nenhum jogo ou exercício encontrado
                </h2>
                <p className="max-w-md text-xs text-muted-foreground">
                  {hasActiveFilters
                    ? 'Ajuste os filtros de tipo, atividade ou período para visualizar mais registros.'
                    : 'Assim que um jogo ou exercício for realizado, ele aparecerá nesta lista.'}
                </p>
                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleClearFilters}
                  >
                    <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    Limpar filtros
                  </Button>
                )}
              </section>
            ) : (
              <StandardizedActivityList items={reportItems} />
            )}
          </div>
        )}
      </div>
    </GamesAppShell>
  );
}
