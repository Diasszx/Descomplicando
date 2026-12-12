import * as React from 'react';
import { toast } from 'sonner';
import {
  UserPlus,
  Search,
  Filter,
  Gamepad2,
  Play,
  UserCheck,
  Pencil,
  Trash2,
  KeyRound,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AnimatedProgressBar } from '@/components/ui/animated-progress-bar';
import { INITIAL_PATIENTS, type Patient } from '../types';
import { PatientModal } from './patient-modal';
import { PatientCredentialsModal } from './patient-credentials-modal';

interface PatientsViewProps {
  onSelectPatientContext?: (patient: Patient | null) => void;
  selectedPatientContextId?: string | null | undefined;
  onNavigateToGames?: () => void;
}

export const PatientsView: React.FC<PatientsViewProps> = ({
  onSelectPatientContext,
  selectedPatientContextId,
  onNavigateToGames,
}) => {
  const [patients, setPatients] = React.useState<Patient[]>(INITIAL_PATIENTS);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedAreaFilter, setSelectedAreaFilter] = React.useState<string>('TODAS');
  
  // Modais de Cadastro/Edição e de Credenciais
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [editingPatient, setEditingPatient] = React.useState<Patient | null>(null);
  
  const [isCredentialsModalOpen, setIsCredentialsModalOpen] = React.useState(false);
  const [credentialsPatient, setCredentialsPatient] = React.useState<Patient | null>(null);

  // Modal de confirmação de exclusão
  const [deletingPatient, setDeletingPatient] = React.useState<Patient | null>(null);

  const [feedbackMessage, setFeedbackMessage] = React.useState<string | null>(null);

  const filteredPatients = React.useMemo(() => {
    return patients.filter((p) => {
      const matchesSearch =
        p.nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.condicaoClinica.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.objetivoAtivo.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesArea =
        selectedAreaFilter === 'TODAS' || p.areaTerapeutica === selectedAreaFilter;
      return matchesSearch && matchesArea;
    });
  }, [patients, searchQuery, selectedAreaFilter]);

  const handleSavePatient = (savedPatient: Patient) => {
    if (editingPatient) {
      setPatients((prev) =>
        prev.map((p) => (p.id === savedPatient.id ? savedPatient : p))
      );
      setFeedbackMessage(`Dados de "${savedPatient.nome}" atualizados com sucesso!`);
      // Se o paciente editado estava no contexto ativo, atualiza também
      if (selectedPatientContextId === savedPatient.id && onSelectPatientContext) {
        onSelectPatientContext(savedPatient);
      }
    } else {
      setPatients((prev) => [savedPatient, ...prev]);
      setFeedbackMessage(`Paciente "${savedPatient.nome}" cadastrado com sucesso!`);
    }
    setEditingPatient(null);
    setTimeout(() => setFeedbackMessage(null), 4000);
  };

  const handleOpenEdit = (patient: Patient, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingPatient(patient);
    setIsModalOpen(true);
  };

  const handleOpenCredentials = (patient: Patient, e: React.MouseEvent) => {
    e.stopPropagation();
    setCredentialsPatient(patient);
    setIsCredentialsModalOpen(true);
  };

  const handleOpenDelete = (patient: Patient, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingPatient(patient);
  };

  const handleConfirmDelete = () => {
    if (!deletingPatient) return;
    const name = deletingPatient.nome;
    if (selectedPatientContextId === deletingPatient.id && onSelectPatientContext) {
      onSelectPatientContext(null);
    }
    setPatients((prev) => prev.filter((p) => p.id !== deletingPatient.id));
    setDeletingPatient(null);
    setFeedbackMessage(`Paciente "${name}" removido do sistema.`);
    setTimeout(() => setFeedbackMessage(null), 4000);
  };

  const handleToggleSelectContext = (patient: Patient) => {
    if (!onSelectPatientContext) return;
    if (selectedPatientContextId === patient.id) {
      onSelectPatientContext(null);
      toast.info('Contexto alternado para: Seu Perfil Profissional (Testes Livres).');
    } else {
      onSelectPatientContext(patient);
      toast.success(
        `Contexto ativado: ${patient.nome}. Partidas jogadas agora serão gravadas no prontuário deste paciente.`,
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast / Alerta de Feedback de Contexto ou Ação */}
      {feedbackMessage && (
        <div className="p-3.5 rounded-xl bg-card border border-primary/30 text-xs font-semibold text-foreground flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-primary" />
            <span>{feedbackMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer font-bold"
          >
            Fechar
          </button>
        </div>
      )}
      {/* Header da Tela com Ações Principais */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Gestão de Pacientes & Prontuários
          </h1>
        </div>

        <Button
          type="button"
          variant="gamified"
          onClick={() => {
            setEditingPatient(null);
            setIsModalOpen(true);
          }}
          className="h-10 px-4 rounded-xl text-xs flex items-center gap-2 self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Cadastrar</span>
        </Button>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-card p-3 rounded-2xl border border-border shadow-xs">
        <div className="md:col-span-2 relative flex items-center">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar"
            className="w-full h-10 pl-10 pr-4 text-xs rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-medium placeholder:text-muted-foreground"
          />
        </div>

        <div className="relative flex items-center">
          <Filter className="w-4 h-4 text-muted-foreground absolute left-3.5 pointer-events-none" />
          <select
            value={selectedAreaFilter}
            onChange={(e) => setSelectedAreaFilter(e.target.value)}
            className="w-full h-10 pl-10 pr-4 text-xs rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-bold"
          >
            <option value="TODAS">Todas as Áreas Terapêuticas</option>
            <option value="Linguagem e Fala">Linguagem e Fala</option>
            <option value="Audição e PAC">Audição e PAC</option>
            <option value="Motricidade Orofacial & Voz">Motricidade Orofacial & Voz</option>
          </select>
        </div>
      </div>

      {/* Grid de Cards de Pacientes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredPatients.map((patient, index) => {
          const isSelected = selectedPatientContextId === patient.id;

          return (
            <div
              key={patient.id}
              style={{ animationDelay: `${index * 50}ms` }}
              className={`animate-stagger-in bg-card-patient rounded-2xl border p-5 flex flex-col justify-between transition-all duration-200 shadow-xs hover:-translate-y-0.5 hover:shadow-md ${
                isSelected
                  ? 'border-primary ring-2 ring-primary/30 shadow-md'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              {/* Topo do Card com Cabeçalho e Barra de Ações Rápidas */}
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-foreground truncate">
                        {patient.nome}
                      </h2>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground font-bold shrink-0 shadow-2xs">
                          <UserCheck className="w-3.5 h-3.5" /> Ativo
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 font-semibold">
                      {patient.idadeCalculada} • {patient.faixa_etaria}
                    </p>
                  </div>

                  {/* Barra de Ações do Card: Acesso, Editar e Excluir */}
                  <div className="flex items-center gap-1 shrink-0">
                    {/* Botão de Ver/Enviar Acesso */}
                    <button
                      type="button"
                      onClick={(e) => handleOpenCredentials(patient, e)}
                      title="Ver e Enviar Credenciais de Acesso"
                      aria-label="Ver e Enviar Credenciais de Acesso"
                      className="p-1.5 rounded-lg border border-border bg-secondary hover:bg-primary hover:text-primary-foreground text-foreground/80 transition-all cursor-pointer shadow-2xs"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                    </button>

                    {/* Botão Editar Paciente */}
                    <button
                      type="button"
                      onClick={(e) => handleOpenEdit(patient, e)}
                      title="Editar informações do paciente"
                      aria-label="Editar informações do paciente"
                      className="p-1.5 rounded-lg border border-border bg-secondary hover:bg-background text-foreground/80 hover:text-primary transition-all cursor-pointer shadow-2xs"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    {/* Botão Excluir Paciente */}
                    <button
                      type="button"
                      onClick={(e) => handleOpenDelete(patient, e)}
                      title="Excluir paciente"
                      aria-label="Excluir paciente"
                      className="p-1.5 rounded-lg border border-border bg-secondary hover:bg-destructive/15 text-muted-foreground hover:text-destructive transition-all cursor-pointer shadow-2xs"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Tag de Área Terapêutica */}
                <div className="mt-2.5 flex items-center justify-between">
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-secondary border border-border text-primary font-bold">
                    {patient.areaTerapeutica}
                  </span>
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    Plano {patient.statusPlano}
                  </span>
                </div>

                {/* Queixa & Objetivo Ativo */}
                <div className="mt-3.5 space-y-2 p-3.5 rounded-xl bg-secondary/50 border border-border">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">
                      Diagnóstico / Queixa
                    </span>
                    <p className="text-xs text-foreground font-semibold line-clamp-1 mt-0.5">
                      {patient.condicaoClinica}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-border">
                    <span className="text-[10px] uppercase font-bold text-primary tracking-wider block">
                      Objetivo Clínico Ativo
                    </span>
                    <p className="text-xs text-foreground font-bold line-clamp-2 mt-0.5 leading-snug">
                      {patient.objetivoAtivo}
                    </p>
                  </div>
                </div>

                {/* Jogos Prescritos / Em Andamento */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs font-bold text-foreground mb-2">
                    <div className="flex items-center gap-1.5 text-primary">
                      <Gamepad2 className="w-4 h-4" />
                      <span>Jogos Prescritos ({patient.jogosPrescritos.length})</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground font-semibold">
                      {patient.jogosPrescritos.reduce((acc, curr) => acc + curr.fasesLiberadas, 0)} fases totais
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {patient.jogosPrescritos.map((jogo) => (
                      <div
                        key={jogo.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-background border border-border text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                          <span className="text-foreground font-semibold truncate text-xs">
                            {jogo.nome}
                          </span>
                        </div>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-secondary text-foreground/80 font-bold shrink-0">
                          {jogo.fasesLiberadas} fases
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Progresso Terapêutico */}
                <div className="mt-4 pt-3 border-t border-border/50">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-foreground mb-1.5">
                    <span>Evolução terapêutica</span>
                    <span className="text-primary font-bold tabular-nums">{patient.progressoPercent}%</span>
                  </div>
                  <AnimatedProgressBar
                    value={patient.progressoPercent}
                    delayMs={index * 50 + 120}
                    label={`Evolução terapêutica de ${patient.nome}`}
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">
                    Último atendimento: {patient.ultimoAtendimento}
                  </p>
                </div>
              </div>

              {/* Botões de Ação do Card */}
              <div className="mt-5 pt-3 border-t border-border flex items-center gap-2">
                {isSelected ? (
                  <button
                    type="button"
                    onClick={() => handleToggleSelectContext(patient)}
                    className="flex-1 h-9 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 bg-foreground text-background hover:bg-foreground/90"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Desmarcar Paciente</span>
                  </button>
                ) : (
                  <Button
                    type="button"
                    variant="gamified"
                    size="sm"
                    onClick={() => handleToggleSelectContext(patient)}
                    className="flex-1 h-9 rounded-xl text-xs flex items-center justify-center gap-1.5"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Selecionar Paciente</span>
                  </Button>
                )}

                {onNavigateToGames && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isSelected && onSelectPatientContext) {
                        onSelectPatientContext(patient);
                      }
                      onNavigateToGames();
                    }}
                    title="Iniciar sessão de jogos com este paciente"
                    className="h-10 px-4 rounded-xl border-2 border-primary/30 bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>Jogar</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal de Cadastro & Edição de Paciente */}
      <PatientModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingPatient(null);
        }}
        onSave={handleSavePatient}
        initialPatient={editingPatient}
      />

      {/* Modal de Compartilhamento Rápido de Credenciais */}
      <PatientCredentialsModal
        isOpen={isCredentialsModalOpen}
        onClose={() => {
          setIsCredentialsModalOpen(false);
          setCredentialsPatient(null);
        }}
        patient={credentialsPatient}
      />

      {/* Modal de Confirmação de Exclusão */}
      {deletingPatient && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/50 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div className="bg-background border border-border w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-destructive/15 text-destructive flex items-center justify-center font-bold shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">Excluir Paciente</h3>
                <p className="text-xs text-muted-foreground font-medium">Esta ação removerá o prontuário da lista ativa.</p>
              </div>
            </div>

            <p className="text-xs text-foreground/85 leading-relaxed bg-secondary/50 p-3 rounded-xl border border-border">
              Tem certeza de que deseja excluir o cadastro de <strong>{deletingPatient.nome}</strong>? O histórico e planos vinculados serão desativados.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingPatient(null)}
                className="px-4 py-2 text-xs font-bold text-foreground hover:bg-secondary rounded-xl border border-border transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-bold text-primary-foreground bg-destructive hover:bg-destructive/90 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Sim, Excluir</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
