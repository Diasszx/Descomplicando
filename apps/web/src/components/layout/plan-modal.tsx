import * as React from 'react';
import { CheckCircle2, CreditCard, MessageSquare, ShieldCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import type { AuthUserProfile, UserRole } from '@fono/shared';
import { Button } from '@/components/ui/button';

interface PlanDetails {
  title: string;
  subtitle: string;
  cycleLabel: string;
  features: readonly string[];
}

const PLAN_BY_ROLE: Record<UserRole, PlanDetails> = {
  AUTONOMO: {
    title: 'Plano Profissional Autônomo',
    subtitle: 'Ambiente clínico completo para atendimento individualizado.',
    cycleLabel: 'Assinatura ativa com renovação mensal',
    features: [
      'Gestão completa de pacientes e prontuários clínicos',
      'Catálogo interativo de jogos fonoaudiológicos',
      'Relatórios de evolução terapêutica e histórico de sessões',
      'Segurança de acesso com verificação em duas etapas (MFA TOTP)',
    ],
  },
  PROFISSIONAL: {
    title: 'Plano Clínico Profissional',
    subtitle: 'Recursos integrados para acompanhamento presencial e remoto.',
    cycleLabel: 'Licença profissional ativa',
    features: [
      'Carteira de pacientes com isolamento de prontuários',
      'Prescrição de jogos e planos terapêuticos personalizados',
      'Histórico consolidado de tentativas e desempenho por nível',
      'Autenticação protegida com MFA TOTP e controle de sessão',
    ],
  },
  ADMIN: {
    title: 'Licença Gestão Institucional',
    subtitle: 'Controle centralizado de profissionais, catálogos e segurança.',
    cycleLabel: 'Licença administrativa ativa',
    features: [
      'Administração de contas profissionais e permissões clínicas',
      'Gerenciamento do catálogo base de jogos terapêuticos',
      'Suporte operacional para redefinição segura de MFA TOTP',
      'Monitoramento estruturado de integridade da plataforma',
    ],
  },
  PACIENTE: {
    title: 'Plano Terapêutico Ativo',
    subtitle: 'Atividades lúdicas liberadas pelo seu fonoaudiólogo.',
    cycleLabel: 'Acompanhamento clínico em andamento',
    features: [
      'Acesso aos jogos liberados no seu plano terapêutico',
      'Acompanhamento do histórico e evolução das atividades',
      'Interface acessível e pensada para conforto visual',
      'Proteção opcional adicional com MFA TOTP',
    ],
  },
};

export interface PlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AuthUserProfile;
}

export const PlanModal: React.FC<PlanModalProps> = ({ isOpen, onClose, user }) => {
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const plan = PLAN_BY_ROLE[user.role];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-dark/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-modal-title"
        className="animate-modal-in w-full max-w-md rounded-2xl border border-border bg-card text-card-foreground shadow-xl overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Cabeçalho do modal */}
        <div className="flex items-center justify-between gap-3 bg-surface-dark px-6 py-4 text-surface-dark-foreground">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-dark-foreground/15 text-highlight">
              <CreditCard className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="plan-modal-title" className="text-base font-bold tracking-tight">
                Meu plano
              </h2>
              <p className="text-xs text-surface-dark-foreground/75">
                Detalhes da sua assinatura atual.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes do plano"
            className="rounded-lg p-1.5 text-surface-dark-foreground/80 hover:bg-surface-dark-foreground/15 hover:text-surface-dark-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Card do plano atual */}
          <div className="rounded-2xl border border-border bg-background p-4 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-extrabold text-foreground leading-snug">
                {plan.title}
              </h3>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-highlight px-2.5 py-0.5 text-xs font-bold text-highlight-foreground">
                Ativo
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">{plan.subtitle}</p>
            <div className="flex items-center gap-1.5 pt-1 text-[11px] font-medium text-primary">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{plan.cycleLabel}</span>
            </div>
          </div>

          {/* Recursos incluídos */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Recursos incluídos
            </h4>
            <ul className="space-y-2">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5 text-xs text-foreground">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-status-easy"
                    aria-hidden="true"
                  />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Ações */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-2.5 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                toast.info('Nossa equipe de suporte clínico está disponível para ajustes do seu plano.')
              }
              className="rounded-xl gap-1.5"
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              Falar com suporte do plano
            </Button>
            <Button type="button" variant="gamified" onClick={onClose} className="rounded-xl px-5">
              Fechar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
