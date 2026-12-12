import * as React from 'react';
import {
  X,
  KeyRound,
  Copy,
  Check,
  Send,
  Mail,
  Lock,
  ExternalLink,
  ShieldCheck,
  User,
} from 'lucide-react';
import { type Patient } from '../types';

interface PatientCredentialsModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient: Patient | null;
}

export const PatientCredentialsModal: React.FC<PatientCredentialsModalProps> = ({
  isOpen,
  onClose,
  patient,
}) => {
  const [copiedType, setCopiedType] = React.useState<'all' | 'email' | 'password' | null>(null);

  if (!isOpen || !patient) return null;

  const userPassword = patient.senhaAcesso || 'Fono@2026Acesso';
  const loginUrl = window.location.origin + '/app/paciente';

  const fullShareText = `Olá! Seguem os dados de acesso do paciente *${patient.nome}* à plataforma FonoGames:\n\n🔗 Link de Acesso: ${loginUrl}\n📧 Login: ${patient.email}\n🔑 Senha: ${userPassword}\n\nQualquer dúvida durante a realização dos exercícios em casa, estou à disposição!`;

  const copyToClipboard = async (text: string, type: 'all' | 'email' | 'password') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2500);
    } catch (err) {
      console.error('Falha ao copiar:', err);
    }
  };

  const handleWhatsAppShare = () => {
    const phoneClean = patient.telefoneResponsavel
      ? patient.telefoneResponsavel.replace(/\D/g, '')
      : '';
    const encodedText = encodeURIComponent(fullShareText);
    const url = phoneClean
      ? `https://wa.me/55${phoneClean}?text=${encodedText}`
      : `https://wa.me/?text=${encodedText}`;
    window.open(url, '_blank');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="credentials-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/50 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="bg-background border border-border w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border bg-card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-bold shadow-xs">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 id="credentials-modal-title" className="text-base font-bold text-foreground">
                Credenciais de Acesso Remoto
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                Envie rapidamente o login e senha para o paciente ou responsável.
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

        {/* Corpo com dados */}
        <div className="p-6 space-y-5">
          {/* Dados do Paciente */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-secondary/60 border border-border">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-background border border-border flex items-center justify-center text-foreground font-bold">
                <User className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-foreground">{patient.nome}</h4>
                <p className="text-xs text-muted-foreground font-medium">
                  {patient.faixa_etaria} • {patient.telefoneResponsavel || 'Sem telefone cadastrado'}
                </p>
              </div>
            </div>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
              Plano {patient.statusPlano}
            </span>
          </div>

          {/* Cartões de Cópia Individual */}
          <div className="space-y-3">
            {/* E-mail */}
            <div className="p-3.5 rounded-xl bg-card border border-border flex items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <Mail className="w-4 h-4 text-primary shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">
                    E-mail de Login
                  </span>
                  <span className="text-xs font-mono font-bold text-foreground truncate block">
                    {patient.email}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard(patient.email, 'email')}
                className="px-3 py-1.5 rounded-lg border border-border bg-secondary hover:bg-background text-xs font-bold text-foreground transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                {copiedType === 'email' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-primary" />
                    <span>Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>

            {/* Senha */}
            <div className="p-3.5 rounded-xl bg-card border border-border flex items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <Lock className="w-4 h-4 text-primary shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">
                    Senha de Acesso
                  </span>
                  <span className="text-xs font-mono font-bold text-foreground truncate block">
                    {userPassword}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard(userPassword, 'password')}
                className="px-3 py-1.5 rounded-lg border border-border bg-secondary hover:bg-background text-xs font-bold text-foreground transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                {copiedType === 'password' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-primary" />
                    <span>Copiada!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Dica de Segurança LGPD */}
          <div className="p-3 rounded-xl bg-secondary/40 border border-border flex items-start gap-2.5 text-xs text-muted-foreground">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p className="leading-relaxed font-medium">
              Estas credenciais dão acesso direto às atividades prescritas em <strong>/app/paciente</strong> sem expor prontuários de outros pacientes.
            </p>
          </div>
        </div>

        {/* Footer com Botões de Ação Rápida */}
        <div className="px-6 py-4 border-t border-border bg-card flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => copyToClipboard(fullShareText, 'all')}
            className="w-full sm:w-auto px-4 py-2 text-xs font-bold text-foreground hover:bg-secondary rounded-xl border border-border transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {copiedType === 'all' ? (
              <>
                <Check className="w-4 h-4 text-primary" />
                <span>Mensagem Completa Copiada!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-muted-foreground" />
                <span>Copiar Mensagem Completa</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="w-full sm:w-auto px-5 py-2.5 text-xs font-bold text-primary-foreground bg-primary hover:bg-primary-hover rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Enviar via WhatsApp</span>
          </button>
        </div>
      </div>
    </div>
  );
};
