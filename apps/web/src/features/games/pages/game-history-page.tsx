import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileBarChart2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useClinicalContext } from '@/features/patients/context/clinical-context';
import { usePatients } from '@/features/patients/hooks/use-patients';
import { useGamesCatalog } from '../hooks/use-games-catalog';
import { normalizeFilterText } from './games-catalog-page';
import { GamesAppShell } from '../components/games-app-shell';
import {
  PatientReportExpandedContent,
  PatientReportRow,
} from '../components/patient-report-row';
import type { ReportKindFilter, ReportPeriodFilter } from '../utils/reports-grouping';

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

export function GameHistoryPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const userRole = session?.user.role;
  const canManagePatients = userRole === 'PROFISSIONAL' || userRole === 'AUTONOMO';

  const { selectedPatient, selectPatient } = useClinicalContext();
  const patientsQuery = usePatients(canManagePatients);
  const catalogQuery = useGamesCatalog();

  const [searchQuery, setSearchQuery] = useState('');
  const [patientFilterId, setPatientFilterId] = useState<string>(
    () => selectedPatient?.id ?? '',
  );
  const [kindFilter, setKindFilter] = useState<ReportKindFilter>('all');
  const [activityKey, setActivityKey] = useState('');
  const [period, setPeriod] = useState<ReportPeriodFilter>('all');
  const [expandedPatientIds, setExpandedPatientIds] = useState<Set<string>>(() =>
    selectedPatient ? new Set([selectedPatient.id]) : new Set(),
  );

  const patients = useMemo(() => patientsQuery.data?.items ?? [], [patientsQuery.data?.items]);
  const catalogGames = useMemo(() => catalogQuery.data?.items ?? [], [catalogQuery.data?.items]);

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

  const filteredPatients = useMemo(() => {
    const normalizedQuery = normalizeFilterText(searchQuery);

    return patients.filter((patient) => {
      if (patientFilterId && patient.id !== patientFilterId) {
        return false;
      }

      if (activityKey && activityKey !== 'voice-tmf') {
        const hasReleasedGame = patient.releasedGames.some((game) => game.slug === activityKey);
        if (!hasReleasedGame) {
          return false;
        }
      }

      if (normalizedQuery) {
        const haystacks = [
          patient.name,
          patient.email,
          patient.ageGroup,
          ...patient.releasedGames.map((game) => game.name),
          'tempo maximo de fonacao',
          'tmf',
        ];
        if (!haystacks.some((text) => normalizeFilterText(text).includes(normalizedQuery))) {
          return false;
        }
      }

      return true;
    });
  }, [patients, patientFilterId, activityKey, searchQuery]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    patientFilterId !== '' ||
    kindFilter !== 'all' ||
    activityKey !== '' ||
    period !== 'all';

  const handleClearFilters = () => {
    setSearchQuery('');
    setPatientFilterId('');
    setKindFilter('all');
    setActivityKey('');
    setPeriod('all');
  };

  const handleToggleExpandPatient = (patientId: string) => {
    setExpandedPatientIds((prev) => {
      const next = new Set(prev);
      if (next.has(patientId)) {
        next.delete(patientId);
      } else {
        next.add(patientId);
      }
      return next;
    });
  };

  const pageSubtitle = canManagePatients
    ? 'Filtre, expanda cada paciente e acompanhe os gráficos de evolução agrupados por jogo ou exercício.'
    : 'Acompanhe seus resultados agrupados por jogo e exercício com gráficos de evolução.';

  return (
    <GamesAppShell pageTitle="Relatórios & Dashboard" pageSubtitle={pageSubtitle}>
      <div className="space-y-6">
        {/* Barra de Filtros */}
        <section
          aria-label="Filtros do relatório"
          className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-12 lg:items-end">
            {canManagePatients && (
              <>
                {/* Busca */}
                <div className="space-y-1.5 lg:col-span-3">
                  <label
                    htmlFor="report-search-input"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Buscar
                  </label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <input
                      id="report-search-input"
                      type="search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Paciente ou jogo..."
                      aria-label="Buscar paciente ou jogo"
                      className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Limpar busca"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Filtro Paciente */}
                <div className="space-y-1.5 lg:col-span-3">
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
                    value={patientFilterId}
                    onChange={(event) => {
                      const nextId = event.target.value;
                      setPatientFilterId(nextId);
                      if (nextId) {
                        setExpandedPatientIds((prev) => new Set([...prev, nextId]));
                      }
                    }}
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="">Todos os pacientes</option>
                    {patients.map((patient) => (
                      <option key={patient.id} value={patient.id}>
                        {patient.name} ({patient.ageGroup})
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {/* Tipo */}
            <div className={cn('space-y-1.5', canManagePatients ? 'lg:col-span-2' : 'lg:col-span-4')}>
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
            <div className={cn('space-y-1.5', canManagePatients ? 'lg:col-span-2' : 'lg:col-span-4')}>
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

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50">
            <p className="text-xs font-medium text-muted-foreground" aria-live="polite">
              {canManagePatients
                ? `Exibindo ${filteredPatients.length} de ${patients.length} ${patients.length === 1 ? 'paciente' : 'pacientes'}`
                : 'Seus resultados agrupados por jogo e exercício'}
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

        {/* Conteúdo: listagem de pacientes (terapeuta) ou própria visão (paciente/admin) */}
        {!canManagePatients ? (
          <PatientReportExpandedContent
            period={period}
            kindFilter={kindFilter}
            activityKey={activityKey}
          />
        ) : patientsQuery.isLoading ? (
          <div className="space-y-3" aria-busy="true">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        ) : patientsQuery.isError ? (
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
        ) : patients.length === 0 ? (
          <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-10 text-center">
            <Users className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
            <h2 className="text-lg font-bold text-foreground">
              Nenhum paciente cadastrado ainda
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Cadastre pacientes para acompanhar relatórios, frequência e gráficos de evolução por
              jogo ou exercício.
            </p>
          </section>
        ) : filteredPatients.length === 0 ? (
          <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-10 text-center">
            <FileBarChart2 className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
            <h2 className="text-lg font-bold text-foreground">
              Nenhum paciente encontrado com os filtros atuais
            </h2>
            <Button type="button" variant="outline" size="sm" onClick={handleClearFilters}>
              <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Limpar filtros
            </Button>
          </section>
        ) : (
          <div className="space-y-4" aria-label="Lista de pacientes no relatório">
            {filteredPatients.map((patient) => {
              const autoExpanded = filteredPatients.length === 1;
              const isExpanded = autoExpanded || expandedPatientIds.has(patient.id);
              return (
                <PatientReportRow
                  key={patient.id}
                  patient={patient}
                  isExpanded={isExpanded}
                  onToggleExpand={() => handleToggleExpandPatient(patient.id)}
                  onOpenCalendar={() => {
                    selectPatient({
                      id: patient.id,
                      name: patient.name,
                      ageGroup: patient.ageGroup,
                    });
                    navigate('/calendario');
                  }}
                  period={period}
                  kindFilter={kindFilter}
                  activityKey={activityKey}
                />
              );
            })}
          </div>
        )}
      </div>
    </GamesAppShell>
  );
}
