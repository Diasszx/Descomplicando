import * as React from 'react';
import {
  X,
  UserPlus,
  Gamepad2,
  Lock,
  Mail,
  Sparkles,
  Check,
  AlertCircle,
  FileText,
  Pencil,
} from 'lucide-react';
import {
  AVAILABLE_GAMES_CATALOG,
  type Patient,
  type AssignedGame,
  type AvailableGameCatalogItem,
} from '../types';

interface PatientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (patient: Patient) => void;
  initialPatient?: Patient | null;
}

export const PatientModal: React.FC<PatientModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialPatient,
}) => {
  const isEditing = Boolean(initialPatient);

  const [nome, setNome] = React.useState('');
  const [dataNascimento, setDataNascimento] = React.useState('');
  const [faixaEtaria, setFaixaEtaria] = React.useState<Patient['faixa_etaria']>('Escolar (6-9)');
  const [email, setEmail] = React.useState('');
  const [senhaAcesso, setSenhaAcesso] = React.useState('');
  const [telefoneResponsavel, setTelefoneResponsavel] = React.useState('');
  const [areaTerapeutica, setAreaTerapeutica] = React.useState('Linguagem e Fala');
  const [condicaoClinica, setCondicaoClinica] = React.useState('');
  const [objetivoAtivo, setObjetivoAtivo] = React.useState('');
  const [statusPlano, setStatusPlano] = React.useState<Patient['statusPlano']>('ATIVO');
  const [selectedGameIds, setSelectedGameIds] = React.useState<string[]>(['game-1']);
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  // Preenche dados ao abrir para edição ou limpa para novo cadastro
  React.useEffect(() => {
    if (initialPatient) {
      setNome(initialPatient.nome);
      setDataNascimento(initialPatient.data_nascimento);
      setFaixaEtaria(initialPatient.faixa_etaria);
      setEmail(initialPatient.email);
      setSenhaAcesso(initialPatient.senhaAcesso || 'Fono@2026Acesso');
      setTelefoneResponsavel(initialPatient.telefoneResponsavel || '');
      setAreaTerapeutica(initialPatient.areaTerapeutica);
      setCondicaoClinica(initialPatient.condicaoClinica);
      setObjetivoAtivo(initialPatient.objetivoAtivo);
      setStatusPlano(initialPatient.statusPlano);
      setSelectedGameIds(initialPatient.jogosPrescritos.map((j) => j.id));
    } else {
      setNome('');
      setDataNascimento('');
      setFaixaEtaria('Escolar (6-9)');
      setEmail('');
      setSenhaAcesso('');
      setTelefoneResponsavel('');
      setAreaTerapeutica('Linguagem e Fala');
      setCondicaoClinica('');
      setObjetivoAtivo('');
      setStatusPlano('ATIVO');
      setSelectedGameIds(['game-1']);
    }
    setErrors({});
  }, [initialPatient, isOpen]);

  // Auto-gera credenciais sugeridas no cadastro inicial
  React.useEffect(() => {
    if (!isEditing && nome.trim().length > 3) {
      const cleanName = nome
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '.');
      setEmail(`${cleanName}@paciente.fonogames.com`);
      if (!senhaAcesso) {
        setSenhaAcesso(`Fono@${Math.floor(1000 + Math.random() * 9000)}`);
      }
    }
  }, [nome, isEditing]);

  // Calcula automaticamente a faixa etária ao informar data de nascimento
  const handleDateChange = (val: string) => {
    setDataNascimento(val);
    if (!val) return;
    const birth = new Date(val);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
      age--;
    }
    if (age <= 5) setFaixaEtaria('Infantil I (3-5)');
    else if (age <= 9) setFaixaEtaria('Escolar (6-9)');
    else if (age <= 14) setFaixaEtaria('Juvenil (10-14)');
    else setFaixaEtaria('Adolescente/Adulto (15+)');
  };

  const toggleGame = (gameId: string) => {
    setSelectedGameIds((prev) =>
      prev.includes(gameId)
        ? prev.filter((id) => id !== gameId)
        : [...prev, gameId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!nome.trim()) newErrors.nome = 'Nome do paciente é obrigatório';
    if (!dataNascimento) newErrors.dataNascimento = 'Data de nascimento é obrigatória';
    if (!email.trim()) newErrors.email = 'E-mail para login do paciente é obrigatório';
    if (!senhaAcesso.trim()) newErrors.senhaAcesso = 'Senha de acesso é obrigatória';
    if (!condicaoClinica.trim()) newErrors.condicaoClinica = 'Diagnóstico ou queixa é obrigatório';
    if (!objetivoAtivo.trim()) newErrors.objetivoAtivo = 'Objetivo clínico ativo é obrigatório';
    if (selectedGameIds.length === 0) {
      newErrors.games = 'Selecione pelo menos um jogo para liberar no plano terapêutico';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const assignedGames: AssignedGame[] = selectedGameIds.map((id) => {
      const found = AVAILABLE_GAMES_CATALOG.find((g: AvailableGameCatalogItem) => g.id === id);
      const existing = initialPatient?.jogosPrescritos.find((j) => j.id === id);
      return {
        id,
        nome: found ? found.nome : (existing?.nome || 'Jogo Clínico'),
        categoria: found ? found.habilidade : (existing?.categoria || 'Habilidade'),
        status: existing?.status || 'ATIVO',
        fasesLiberadas: existing?.fasesLiberadas || 3,
      };
    });

    const birth = new Date(dataNascimento);
    const now = new Date();
    let calculatedAge = now.getFullYear() - birth.getFullYear();

    const patientData: Patient = {
      id: initialPatient ? initialPatient.id : `p-${Date.now()}`,
      usuario_id: initialPatient ? initialPatient.usuario_id : `usr-${Date.now()}`,
      nome: nome.trim(),
      email: email.trim(),
      senhaAcesso: senhaAcesso.trim(),
      telefoneResponsavel: telefoneResponsavel.trim() || undefined,
      data_nascimento: dataNascimento,
      idadeCalculada: `${calculatedAge} anos`,
      faixa_etaria: faixaEtaria,
      condicaoClinica: condicaoClinica.trim(),
      objetivoAtivo: objetivoAtivo.trim(),
      areaTerapeutica,
      ultimoAtendimento: initialPatient ? initialPatient.ultimoAtendimento : 'Recém cadastrado',
      progressoPercent: initialPatient ? initialPatient.progressoPercent : 0,
      jogosPrescritos: assignedGames,
      statusPlano,
    };

    onSave(patientData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/50 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="bg-background border border-border w-full max-w-3xl max-h-[92vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border bg-card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-bold shadow-xs">
              {isEditing ? <Pencil className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            </div>
            <div>
              <h2 id="modal-title" className="text-base font-bold text-foreground">
                {isEditing ? `Editar Paciente: ${initialPatient?.nome}` : 'Cadastrar Novo Paciente & Prescrição'}
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                {isEditing
                  ? 'Atualize dados do prontuário, credenciais de acesso e plano terapêutico.'
                  : 'Gere o prontuário, as credenciais de acesso remoto e libere os jogos iniciais.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
            aria-label="Fechar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body com scroll */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Seção 1: Dados do Prontuário */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
              <FileText className="w-4 h-4" />
              <span>1. Dados Pessoais & Prontuário Clínico (Tabela PACIENTES)</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Pedro Henrique de Souza"
                  className="w-full h-10 px-3 text-sm rounded-xl bg-card border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-medium"
                />
                {errors.nome && (
                  <p className="text-[11px] text-destructive font-bold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.nome}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Telefone / WhatsApp do Responsável
                </label>
                <input
                  type="text"
                  value={telefoneResponsavel}
                  onChange={(e) => setTelefoneResponsavel(e.target.value)}
                  placeholder="(00) 00000-0000"
                  className="w-full h-10 px-3 text-sm rounded-xl bg-card border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Data de Nascimento *
                </label>
                <input
                  type="date"
                  value={dataNascimento}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-xl bg-card border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-medium"
                />
                {errors.dataNascimento && (
                  <p className="text-[11px] text-destructive font-bold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.dataNascimento}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Faixa Etária (Classificação Automática)
                </label>
                <select
                  value={faixaEtaria}
                  onChange={(e) => setFaixaEtaria(e.target.value as Patient['faixa_etaria'])}
                  className="w-full h-10 px-3 text-sm rounded-xl bg-secondary border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-bold"
                >
                  <option value="Infantil I (3-5)">Infantil I (3 a 5 anos)</option>
                  <option value="Escolar (6-9)">Escolar (6 a 9 anos)</option>
                  <option value="Juvenil (10-14)">Juvenil (10 a 14 anos)</option>
                  <option value="Adolescente/Adulto (15+)">Adolescente/Adulto (15+)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Seção 2: Credenciais de Acesso Remoto (USUARIOS) */}
          <div className="p-4 rounded-xl bg-secondary/50 border border-border space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
              <Lock className="w-4 h-4" />
              <span>2. Credenciais de Acesso para Casa / Remoto (RF03 / Tabela USUARIOS)</span>
            </div>
            <p className="text-xs text-muted-foreground font-medium">
              O paciente ou responsável utilizará estas credenciais para fazer login no portal do paciente e jogar em casa.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  E-mail de Acesso Gerado *
                </label>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-muted-foreground absolute left-3 pointer-events-none" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="paciente@paciente.fonogames.com"
                    className="w-full h-10 pl-9 pr-3 text-xs rounded-xl bg-card border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-mono font-semibold"
                  />
                </div>
                {errors.email && (
                  <p className="text-[11px] text-destructive font-bold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Senha de Acesso *
                </label>
                <input
                  type="text"
                  value={senhaAcesso}
                  onChange={(e) => setSenhaAcesso(e.target.value)}
                  placeholder="Senha do paciente"
                  className="w-full h-10 px-3 text-xs rounded-xl bg-card border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-mono font-bold"
                />
                {errors.senhaAcesso && (
                  <p className="text-[11px] text-destructive font-bold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.senhaAcesso}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Seção 3: Diagnóstico e Metas Clínicas */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>3. Matriz Terapêutica & Diagnóstico (Área & Objetivo Clínico)</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Área Terapêutica de Foco
                </label>
                <select
                  value={areaTerapeutica}
                  onChange={(e) => setAreaTerapeutica(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-xl bg-card border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-semibold"
                >
                  <option value="Linguagem e Fala">Linguagem e Fala</option>
                  <option value="Audição e PAC">Audição e Processamento Auditivo (PAC)</option>
                  <option value="Motricidade Orofacial & Voz">Motricidade Orofacial & Voz</option>
                  <option value="Fluência">Fluência e Gagueira</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Status do Plano Terapêutico
                </label>
                <select
                  value={statusPlano}
                  onChange={(e) => setStatusPlano(e.target.value as Patient['statusPlano'])}
                  className="w-full h-10 px-3 text-sm rounded-xl bg-secondary border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-bold"
                >
                  <option value="ATIVO">ATIVO (Em andamento)</option>
                  <option value="PAUSADO">PAUSADO (Suspenso temporariamente)</option>
                  <option value="CONCLUIDO">CONCLUIDO (Alta terapêutica)</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-foreground mb-1">
                  Diagnóstico / Queixa Clínica *
                </label>
                <input
                  type="text"
                  value={condicaoClinica}
                  onChange={(e) => setCondicaoClinica(e.target.value)}
                  placeholder="Ex: Troca articulatória (/r/ e /l/), desvio fonológico"
                  className="w-full h-10 px-3 text-sm rounded-xl bg-card border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-medium"
                />
                {errors.condicaoClinica && (
                  <p className="text-[11px] text-destructive font-bold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.condicaoClinica}
                  </p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-foreground mb-1">
                  Objetivo Clínico Ativo (Meta Mensurável) *
                </label>
                <input
                  type="text"
                  value={objetivoAtivo}
                  onChange={(e) => setObjetivoAtivo(e.target.value)}
                  placeholder="Ex: Trabalhar discriminação auditiva e evocação correta do arquifonema /S/"
                  className="w-full h-10 px-3 text-sm rounded-xl bg-card border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-medium"
                />
                {errors.objetivoAtivo && (
                  <p className="text-[11px] text-destructive font-bold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.objetivoAtivo}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Seção 4: Prescrição e Liberação de Jogos */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
                <Gamepad2 className="w-4 h-4" />
                <span>4. Jogos Liberados no Plano Terapêutico (RF05 / PLANO_OBJETIVOS)</span>
              </div>
              <span className="text-xs text-primary font-bold">
                {selectedGameIds.length} selecionado(s)
              </span>
            </div>
            <p className="text-xs text-muted-foreground font-medium">
              Selecione quais jogos estarão desbloqueados para o paciente executar no consultório e em casa.
            </p>

            {errors.games && (
              <p className="text-[11px] text-destructive font-bold flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> {errors.games}
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {AVAILABLE_GAMES_CATALOG.map((game: AvailableGameCatalogItem) => {
                const isSelected = selectedGameIds.includes(game.id);
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => toggleGame(game.id)}
                    className={`p-3 rounded-xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-primary/10 border-primary ring-1 ring-primary/30 shadow-xs'
                        : 'bg-card border-border hover:border-primary/40'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isSelected
                          ? 'bg-primary text-primary-foreground font-bold'
                          : 'border border-border bg-background text-transparent'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-xs font-bold text-foreground truncate">
                          {game.nome}
                        </h4>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-primary font-bold shrink-0">
                          {game.mecanica}
                        </span>
                      </div>
                      <p className="text-xs text-primary font-bold mt-0.5">
                        {game.habilidade}
                      </p>
                      <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5 font-medium">
                        {game.descricao}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </form>

        {/* Footer com botões */}
        <div className="px-6 py-4 border-t border-border bg-card flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-foreground hover:bg-secondary rounded-xl border border-border transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-5 py-2.5 text-xs font-bold text-primary-foreground bg-primary hover:bg-primary-hover rounded-xl shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer"
          >
            {isEditing ? <Pencil className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            <span>{isEditing ? 'Salvar Alterações' : 'Salvar Prontuário & Liberar Jogos'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
