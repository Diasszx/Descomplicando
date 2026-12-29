import { useMemo, useState } from 'react';
import {
  CalendarCheck2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Gamepad2,
  Mic,
  RotateCcw,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useClinicalContext } from '@/features/patients/context/clinical-context';
import { usePatients } from '@/features/patients/hooks/use-patients';
import { formatPatientAgeLabel } from '@/features/patients/types';
import { useGameHistory } from '@/features/games/hooks/use-game-history';
import { useVoiceTmfHistory } from '@/features/voice-tmf/hooks/use-voice-tmf';
import { GamesAppShell } from '@/features/games/components/games-app-shell';
import {
  buildCalendarActivities,
  buildMonthCalendarDays,
  computeEngagementStats,
  groupActivitiesByDay,
  parseLocalDateKey,
  toLocalDateKey,
  type CalendarActivityEntry,
} from '../utils/calendar-metrics';

const WEEKDAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

const ORIGIN_LABELS: Record<CalendarActivityEntry['origin'], string> = {
  CLINICA_PRESENCIAL: 'Clínica Presencial',
  CASA_REMOTO: 'Casa (Remoto)',
  TESTE_PROFISSIONAL_AUTONOMO: 'Teste / Autônomo',
};

function formatMonthYear(year: number, monthIndex: number): string {
  const label = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, monthIndex, 1));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function formatFullDatePtBr(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  const label = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function formatTimePtBr(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

export function CalendarPage() {
  const { session } = useAuth();
  const userRole = session?.user.role;
  const canManagePatients = userRole === 'PROFISSIONAL' || userRole === 'AUTONOMO';

  const { selectedPatient, selectPatient, clearPatient } = useClinicalContext();
  const patientsQuery = usePatients(canManagePatients);
  const patients = patientsQuery.data?.items ?? [];
  const activePatientRecord = selectedPatient
    ? patients.find((item) => item.id === selectedPatient.id)
    : undefined;
  const activePatientBirthDate = activePatientRecord?.birthDate ?? selectedPatient?.birthDate;

  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(() => toLocalDateKey(new Date()));

  const shouldLoadHistory = userRole === 'PACIENTE' || !canManagePatients || Boolean(selectedPatient);
  const targetPatientId = canManagePatients ? selectedPatient?.id : undefined;

  const gameHistoryQuery = useGameHistory(targetPatientId, 50, shouldLoadHistory);
  const tmfHistoryQuery = useVoiceTmfHistory(targetPatientId, 100, shouldLoadHistory);

  const activities = useMemo(
    () =>
      buildCalendarActivities(
        gameHistoryQuery.data?.items ?? [],
        tmfHistoryQuery.data?.items ?? [],
      ),
    [gameHistoryQuery.data?.items, tmfHistoryQuery.data?.items],
  );

  const activitiesByDay = useMemo(() => groupActivitiesByDay(activities), [activities]);

  const calendarDays = useMemo(
    () => buildMonthCalendarDays(viewYear, viewMonth, today),
    [viewYear, viewMonth, today],
  );

  const stats = useMemo(
    () => computeEngagementStats(activities, viewYear, viewMonth, today),
    [activities, viewYear, viewMonth, today],
  );

  const selectedDayActivities = activitiesByDay.get(selectedDateKey) ?? [];

  const isLoading = shouldLoadHistory && (gameHistoryQuery.isLoading || tmfHistoryQuery.isLoading);
  const isError = shouldLoadHistory && (gameHistoryQuery.isError || tmfHistoryQuery.isError);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleGoToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDateKey(toLocalDateKey(now));
  };

  const handleSelectDay = (dateKey: string, isCurrentMonth: boolean) => {
    setSelectedDateKey(dateKey);
    if (!isCurrentMonth) {
      const parsed = parseLocalDateKey(dateKey);
      setViewYear(parsed.getFullYear());
      setViewMonth(parsed.getMonth());
    }
  };

  return (
    <GamesAppShell>
      <div className="space-y-6">
        {/* Seletor de paciente para terapeuta */}
        {canManagePatients && (
          <section
            aria-label="Selecionar paciente no calendário"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warm-amber-subtle text-warm-amber-subtle-foreground border border-warm-amber/35">
                <UserCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Paciente analisado
                </p>
                <p className="truncate text-sm font-bold text-foreground">
                  {selectedPatient
                    ? activePatientBirthDate
                      ? `${selectedPatient.name} (${formatPatientAgeLabel(activePatientBirthDate)})`
                      : selectedPatient.name
                    : 'Nenhum paciente selecionado'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="calendar-patient-select" className="sr-only">
                Selecionar paciente
              </label>
              <select
                id="calendar-patient-select"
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
                      birthDate: chosen.birthDate,
                    });
                  }
                }}
                className="h-10 min-w-[220px] rounded-xl border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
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
          </section>
        )}

        {/* Sem paciente selecionado (terapeuta) */}
        {canManagePatients && !selectedPatient ? (
          <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-10 text-center shadow-xs">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-warm-peach text-warm-peach-foreground border border-warm-peach-border">
              <CalendarDays className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-bold text-foreground">
              Escolha um paciente para abrir o calendário
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Selecione um paciente acima (ou clique no ícone de calendário dentro do card do
              paciente) para visualizar os dias de uso, sequência e jogos realizados.
            </p>
          </section>
        ) : (
          <>
            {isError && (
              <Alert variant="destructive">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm">
                    Não foi possível carregar todas as atividades do calendário neste momento.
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
            )}

            {/* KPIs de Engajamento */}
            <section
              aria-label="Indicadores de engajamento"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-warm-amber-subtle text-warm-amber-subtle-foreground border border-warm-amber/35">
                  <CalendarCheck2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Dias ativos no mês
                  </p>
                  <p className="text-2xl font-extrabold text-foreground tabular-nums">
                    {stats.activeDaysInMonth}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-warm-coral-subtle text-warm-coral-subtle-foreground border border-warm-peach-border">
                  <Flame className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Sequência atual
                  </p>
                  <p className="text-2xl font-extrabold text-foreground tabular-nums">
                    {stats.currentStreakDays}{' '}
                    <span className="text-xs font-semibold text-muted-foreground">
                      {stats.currentStreakDays === 1 ? 'dia' : 'dias'}
                    </span>
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Recorde: {stats.longestStreakDays}{' '}
                    {stats.longestStreakDays === 1 ? 'dia' : 'dias'}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground border border-border/70">
                  <Gamepad2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Atividades no mês
                  </p>
                  <p className="text-2xl font-extrabold text-foreground tabular-nums">
                    {stats.sessionsInMonth}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-status-easy/15 text-status-easy border border-status-easy/30">
                  <TrendingUp className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Média de acerto
                  </p>
                  <p className="text-2xl font-extrabold text-foreground tabular-nums">
                    {stats.averageAccuracyInMonth !== null
                      ? `${stats.averageAccuracyInMonth}%`
                      : '—'}
                  </p>
                </div>
              </div>
            </section>

            {/* Calendário Mensal + Painel Lateral do Dia */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section
                aria-label="Calendário mensal de uso"
                className="lg:col-span-8 rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold text-foreground">
                    {formatMonthYear(viewYear, viewMonth)}
                  </h2>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handlePrevMonth}
                      aria-label="Mês anterior"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={handleGoToday}>
                      Hoje
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleNextMonth}
                      aria-label="Próximo mês"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {isLoading ? (
                  <div className="grid grid-cols-7 gap-2" aria-busy="true">
                    {Array.from({ length: 14 }).map((_, i) => (
                      <Skeleton key={i} className="h-20 w-full rounded-xl" />
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-7 gap-1.5 text-center">
                      {WEEKDAY_LABELS.map((day) => (
                        <div
                          key={day}
                          className="py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                        >
                          {day}
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1.5">
                      {calendarDays.map((cell) => {
                        const dayItems = activitiesByDay.get(cell.dateKey) ?? [];
                        const hasActivity = dayItems.length > 0;
                        const isSelected = cell.dateKey === selectedDateKey;

                        const uniqueTitles = Array.from(
                          new Set(
                            dayItems.map((item) =>
                              item.kind === 'exercicio' ? 'TMF' : item.title,
                            ),
                          ),
                        );
                        const shownTitles = uniqueTitles.slice(0, 2);
                        const extraTitlesCount = Math.max(
                          0,
                          uniqueTitles.length - shownTitles.length,
                        );

                        return (
                          <button
                            key={cell.dateKey}
                            type="button"
                            onClick={() => handleSelectDay(cell.dateKey, cell.isCurrentMonth)}
                            aria-pressed={isSelected}
                            aria-label={`${formatFullDatePtBr(cell.dateKey)}${
                              hasActivity
                                ? `, ${dayItems.length} ${dayItems.length === 1 ? 'atividade' : 'atividades'}: ${uniqueTitles.join(', ')}`
                                : ', sem atividades registradas'
                            }`}
                            className={cn(
                              'group flex min-h-[76px] sm:min-h-[92px] flex-col items-start justify-between rounded-xl border p-1.5 sm:p-2 text-left transition-all cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                              !cell.isCurrentMonth && 'opacity-45 bg-muted/40 border-border/50',
                              cell.isCurrentMonth &&
                                !hasActivity &&
                                'bg-background border-border/70 hover:bg-muted/60',
                              hasActivity &&
                                'bg-warm-peach/65 border-warm-peach-border hover:bg-warm-peach',
                              cell.isToday && 'ring-1 ring-warm-amber',
                              isSelected && 'ring-2 ring-primary border-primary shadow-sm',
                            )}
                          >
                            <div className="flex w-full items-center justify-between gap-1">
                              <span
                                className={cn(
                                  'inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-1 text-xs font-bold tabular-nums',
                                  cell.isToday
                                    ? 'bg-warm-amber text-warm-amber-foreground'
                                    : hasActivity
                                      ? 'text-warm-peach-foreground'
                                      : 'text-foreground',
                                )}
                              >
                                {cell.dayNumber}
                              </span>
                              {hasActivity && (
                                <span className="hidden sm:inline-flex items-center rounded-full bg-card/80 px-1.5 py-0.5 text-[9px] font-bold text-foreground tabular-nums border border-border/50">
                                  {dayItems.length}
                                </span>
                              )}
                            </div>

                            {hasActivity && (
                              <div className="mt-1 flex w-full flex-col gap-0.5 min-w-0">
                                {shownTitles.map((title) => {
                                  const isExercise = title === 'TMF';
                                  return (
                                    <span
                                      key={title}
                                      className={cn(
                                        'hidden sm:block truncate rounded-md px-1.5 py-0.5 text-[9px] font-bold leading-tight',
                                        isExercise
                                          ? 'bg-warm-coral-strong text-warm-coral-foreground'
                                          : 'bg-primary text-primary-foreground',
                                      )}
                                      title={title}
                                    >
                                      {title}
                                    </span>
                                  );
                                })}
                                {extraTitlesCount > 0 && (
                                  <span className="hidden sm:inline text-[9px] font-bold text-warm-peach-foreground pl-0.5">
                                    +{extraTitlesCount}
                                  </span>
                                )}
                                <span
                                  className="sm:hidden h-2 w-2 rounded-full bg-warm-coral-strong self-center"
                                  aria-hidden="true"
                                />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Legenda */}
                    <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-border/50 text-[11px] font-medium text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-warm-peach border border-warm-peach-border" />
                        Dia com uso
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
                        Jogo
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-warm-coral-strong" />
                        Exercício (TMF)
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-warm-amber" />
                        Hoje
                      </span>
                    </div>
                  </>
                )}
              </section>

              {/* Painel Lateral */}
              <aside className="lg:col-span-4 space-y-5">
                <section
                  aria-label="Atividades do dia selecionado"
                  className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4"
                >
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                      Dia selecionado
                    </p>
                    <h3 className="text-sm font-extrabold text-foreground mt-0.5">
                      {formatFullDatePtBr(selectedDateKey)}
                    </h3>
                  </div>

                  {selectedDayActivities.length === 0 ? (
                    <div className="rounded-xl border border-border/70 bg-background p-5 text-center space-y-1.5">
                      <CalendarDays
                        className="mx-auto h-6 w-6 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <p className="text-xs font-semibold text-foreground">
                        Sem atividades nesta data
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Escolha um dia destacado no calendário para ver os jogos e exercícios
                        realizados.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-2.5">
                      {selectedDayActivities.map((item) => (
                        <li
                          key={item.id}
                          className="rounded-xl border border-border bg-background p-3 space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <Badge variant={item.kind === 'exercicio' ? 'coral' : 'default'}>
                              {item.kind === 'exercicio' ? (
                                <>
                                  <Mic className="mr-1 h-3 w-3" aria-hidden="true" />
                                  Exercício
                                </>
                              ) : (
                                <>
                                  <Gamepad2 className="mr-1 h-3 w-3" aria-hidden="true" />
                                  Jogo
                                </>
                              )}
                            </Badge>
                            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {formatTimePtBr(item.startedAt)}
                            </span>
                          </div>

                          <div>
                            <p className="text-sm font-bold text-foreground">{item.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.subtitle} • {ORIGIN_LABELS[item.origin]}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-semibold">
                            {item.kind === 'jogo' ? (
                              <>
                                <span className="rounded-full bg-status-easy/15 px-2 py-0.5 text-status-easy tabular-nums">
                                  {Math.round(item.accuracyPercentage ?? 0)}% acerto
                                </span>
                                <span className="text-muted-foreground tabular-nums">
                                  {item.correctCount ?? 0} acertos / {item.errorCount ?? 0} erros
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="rounded-full bg-warm-amber-subtle px-2 py-0.5 text-warm-amber-subtle-foreground border border-warm-amber/35 tabular-nums">
                                  Média {((item.averageDurationMs ?? 0) / 1000).toFixed(1)}s
                                </span>
                                <span className="text-muted-foreground tabular-nums">
                                  Faixa {item.minDurationSeconds}s–{item.maxDurationSeconds}s
                                </span>
                              </>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section
                  aria-label="Jogos e exercícios praticados no mês"
                  className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3"
                >
                  <h3 className="text-sm font-extrabold text-foreground">
                    Praticados em {formatMonthYear(viewYear, viewMonth)}
                  </h3>
                  {stats.gamesSummaryInMonth.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Nenhuma atividade registrada neste mês.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {stats.gamesSummaryInMonth.map((entry) => (
                        <li
                          key={`${entry.kind}-${entry.title}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background px-3 py-2 text-xs"
                        >
                          <span className="inline-flex items-center gap-2 font-semibold text-foreground min-w-0">
                            {entry.kind === 'exercicio' ? (
                              <Mic className="h-3.5 w-3.5 shrink-0 text-warm-coral-strong" aria-hidden="true" />
                            ) : (
                              <Gamepad2 className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                            )}
                            <span className="truncate">{entry.title}</span>
                          </span>
                          <span className="rounded-full bg-warm-peach px-2 py-0.5 text-[10px] font-bold text-warm-peach-foreground border border-warm-peach-border tabular-nums shrink-0">
                            {entry.sessionsCount}{' '}
                            {entry.sessionsCount === 1 ? 'sessão' : 'sessões'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </aside>
            </div>
          </>
        )}
      </div>
    </GamesAppShell>
  );
}
