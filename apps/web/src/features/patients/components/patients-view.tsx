import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  CalendarDays,
  Clock,
  Gamepad2,
  Mail,
  Play,
  RotateCcw,
  Search,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import type { PatientSummary } from '@fono/shared';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useClinicalContext } from '../context/clinical-context';
import { usePatients } from '../hooks/use-patients';
import {
  formatPatientAgeLabel,
  formatPatientLastLogin,
  PLAN_STATUS_LABELS,
} from '../types';
import { PatientModal } from './patient-modal';
import { WeeklyGoalBadge } from './weekly-goal-badge';
import { PatientActivationControls } from './patient-activation-controls';

export interface PatientsViewProps {
  onNavigateToGames?: () => void;
}

export const PatientsView: React.FC<PatientsViewProps> = ({ onNavigateToGames }) => {
  const navigate = useNavigate();
  const patientsQuery = usePatients(true);
  const { selectedPatient, selectPatient, clearPatient } = useClinicalContext();
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [editingPatient, setEditingPatient] = React.useState<PatientSummary | null>(null);

  const handleOpenCreateModal = () => {
    setEditingPatient(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (patient: PatientSummary) => {
    setEditingPatient(patient);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingPatient(null);
  };

  const patients = React.useMemo(
    () => patientsQuery.data?.items ?? [],
    [patientsQuery.data?.items],
  );

  const filteredPatients = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return patients;
    }
    return patients.filter(
      (patient) =>
        patient.name.toLowerCase().includes(query) ||
        patient.email.toLowerCase().includes(query) ||
        patient.ageGroup.toLowerCase().includes(query) ||
        patient.releasedGames.some((game) => game.name.toLowerCase().includes(query)),
    );
  }, [patients, searchQuery]);

  const handleToggleSelectContext = (patient: PatientSummary) => {
    if (selectedPatient?.id === patient.id) {
      clearPatient();
      toast.info('Contexto alternado para: Seu Perfil Profissional (Testes Livres).');
    } else {
      selectPatient({
        id: patient.id,
        name: patient.name,
        ageGroup: patient.ageGroup,
      });
      toast.success(
        `Contexto ativado: ${patient.name}. Partidas jogadas agora serão gravadas no prontuário deste paciente.`,
      );
    }
  };

  const handlePlayWithPatient = (patient: PatientSummary) => {
    if (selectedPatient?.id !== patient.id) {
      selectPatient({
        id: patient.id,
        name: patient.name,
        ageGroup: patient.ageGroup,
      });
    }
    if (onNavigateToGames) {
      onNavigateToGames();
    } else {
      navigate('/jogos');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header da Tela com Ações Principais */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Gestão de Pacientes &amp; Prontuários
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Cadastre pacientes, libere jogos ativos do catálogo e alterne o contexto de atendimento.
          </p>
        </div>

        <Button
          type="button"
          variant="gamified"
          onClick={handleOpenCreateModal}
          className="h-10 px-4 rounded-xl text-xs flex items-center gap-2 self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>Cadastrar Novo Paciente</span>
        </Button>
      </div>

      {/* Barra de Busca */}
      <div className="bg-card p-3 rounded-2xl border border-border">
        <div className="relative flex items-center">
          <Search
            className="w-4 h-4 text-muted-foreground absolute left-3.5 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nome do paciente, e-mail, faixa etária ou jogo liberado..."
            aria-label="Buscar pacientes"
            className="w-full h-10 pl-10 pr-4 text-xs rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground"
          />
        </div>
      </div>

      {/* Estados: Loading, Error, Empty, Lista */}
      {patientsQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      ) : patientsQuery.isError ? (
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
      ) : patients.length === 0 ? (
        <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-10 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <Users className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1 max-w-md">
            <h2 className="text-base font-bold text-foreground">
              Nenhum paciente cadastrado ainda
            </h2>
            <p className="text-xs text-muted-foreground">
              Cadastre seu primeiro paciente para gerar as credenciais de acesso e liberar os jogos
              ativos do plano terapêutico.
            </p>
          </div>
          <Button
            type="button"
            variant="gamified"
            size="sm"
            onClick={handleOpenCreateModal}
            className="rounded-xl mt-1 flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>Cadastrar Primeiro Paciente</span>
          </Button>
        </section>
      ) : filteredPatients.length === 0 ? (
        <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-10 text-center shadow-xs">
          <Users className="w-8 h-8 text-muted-foreground" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-foreground">Nenhum paciente encontrado</h2>
            <p className="text-xs text-muted-foreground">
              Tente buscar por outro nome ou limpe o filtro de pesquisa.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSearchQuery('')}
            className="rounded-xl"
          >
            Limpar busca
          </Button>
        </section>
      ) : (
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
                className={`animate-stagger-in bg-patient-dark text-patient-dark-foreground rounded-2xl border p-5 flex flex-col justify-between transition-all duration-200 shadow-lg hover:-translate-y-0.5 hover:shadow-xl ${
                  isSelected
                    ? 'border-highlight ring-2 ring-highlight/50'
                    : 'border-patient-dark-foreground/10 hover:border-highlight/40'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-sm font-extrabold uppercase tracking-tight text-patient-dark-foreground truncate">
                          {patient.name}
                        </h2>
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-warm-amber text-warm-amber-foreground font-bold shrink-0">
                            <UserCheck className="w-3 h-3" aria-hidden="true" /> Ativo
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-patient-dark-muted mt-0.5 font-medium">
                        {formatPatientAgeLabel(patient.birthDate)} • {patient.ageGroup}
                      </p>
                    </div>

                    <span
                      className={`text-[10px] px-2.5 py-0.5 rounded-full border font-semibold shrink-0 ${
                        patient.activePlanStatus === 'ACTIVE'
                          ? 'bg-warm-amber/15 border-warm-amber/40 text-warm-amber'
                          : 'bg-patient-dark-foreground/15 border-patient-dark-foreground/15 text-patient-dark-foreground'
                      }`}
                    >
                      Plano {planStatusLabel}
                    </span>
                  </div>

                  {/* Acesso e último login */}
                  <div className="mt-3.5 space-y-1.5 p-3 rounded-xl bg-patient-dark-surface/75 border border-patient-dark-foreground/10">
                    <div className="flex items-center gap-2 text-xs text-patient-dark-foreground min-w-0">
                      <Mail
                        className="w-3.5 h-3.5 text-patient-dark-muted shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate font-mono text-[11px]">{patient.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-patient-dark-muted pt-1 border-t border-patient-dark-foreground/10">
                      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="text-[11px]">
                        Último acesso: {formatPatientLastLogin(patient.lastLoginAt)}
                      </span>
                    </div>
                    <PatientActivationControls patient={patient} />
                  </div>

                  {/* Progresso da Meta Semanal */}
                  <div className="mt-3">
                    <WeeklyGoalBadge
                      weeklyGoal={patient.weeklyGoal}
                      onConfigureClick={() => handleOpenEditModal(patient)}
                    />
                  </div>

                  {/* Jogos Reais Liberados */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[11px] font-bold text-patient-dark-foreground mb-1.5">
                      <div className="flex items-center gap-1.5 text-highlight">
                        <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Jogos Liberados ({patient.releasedGames.length})</span>
                      </div>
                    </div>

                    {patient.releasedGames.length === 0 ? (
                      <p className="text-[11px] text-patient-dark-muted p-2 rounded-lg bg-patient-dark-surface/60 border border-patient-dark-foreground/10">
                        Nenhum jogo ativo liberado neste plano.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {patient.releasedGames.map((game) => (
                          <div
                            key={game.id}
                            className="flex items-center justify-between gap-2 p-2 rounded-lg bg-patient-dark-surface/60 border border-patient-dark-foreground/10 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2 h-2 rounded-full bg-highlight shrink-0"
                                aria-hidden="true"
                              />
                              <span className="text-patient-dark-foreground font-medium truncate text-[11px]">
                                {game.name}
                              </span>
                            </div>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-patient-dark-foreground/15 text-patient-dark-foreground font-semibold shrink-0">
                              {game.levelsCount} {game.levelsCount === 1 ? 'nível' : 'níveis'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Botões de Ação */}
                <div className="mt-5 pt-3 border-t border-patient-dark-foreground/10 flex items-center gap-2">
                  {isSelected ? (
                    <button
                      type="button"
                      onClick={() => handleToggleSelectContext(patient)}
                      className="flex-1 h-9 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 bg-highlight/20 border border-highlight/60 text-patient-dark-foreground hover:bg-highlight/30"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-highlight" aria-hidden="true" />
                      <span>Desmarcar Paciente</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleToggleSelectContext(patient)}
                      className="flex-1 h-9 rounded-xl bg-cta-light hover:bg-cta-light-hover text-cta-light-foreground text-xs font-bold shadow-sm transition-colors flex items-center justify-center gap-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-cta-light-icon" aria-hidden="true" />
                      <span>Selecionar Paciente</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      selectPatient({
                        id: patient.id,
                        name: patient.name,
                        ageGroup: patient.ageGroup,
                      });
                      navigate('/calendario');
                    }}
                    aria-label={`Ver calendário de ${patient.name}`}
                    title="Ver calendário de uso"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-patient-dark-foreground/20 bg-patient-dark-surface/80 hover:bg-warm-amber/20 hover:border-warm-amber/50 text-patient-dark-foreground hover:text-warm-amber transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <CalendarDays className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePlayWithPatient(patient)}
                    title="Iniciar sessão de jogos com este paciente"
                    className="h-9 px-3 rounded-xl border border-patient-dark-foreground/20 bg-patient-dark-surface/80 hover:bg-patient-dark-foreground/15 text-patient-dark-foreground text-xs font-semibold transition-colors flex items-center gap-1"
                  >
                    <Play className="w-3.5 h-3.5 text-highlight" aria-hidden="true" />
                    <span>Jogar</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal de Cadastro / Edição */}
      <PatientModal
        isOpen={isModalOpen}
        initialPatient={editingPatient}
        onClose={handleCloseModal}
      />
    </div>
  );
};
