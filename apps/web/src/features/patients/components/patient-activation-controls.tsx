import * as React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { MailCheck, RefreshCw } from 'lucide-react';
import type { PatientSummary } from '@fono/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { patientsApiService } from '../services/patients-api.service';

export interface PatientActivationControlsProps {
  patient: PatientSummary;
}

export const PatientActivationControls: React.FC<PatientActivationControlsProps> = ({
  patient,
}) => {
  const queryClient = useQueryClient();

  const confirmMutation = useMutation({
    mutationFn: () => patientsApiService.confirmPatientInvite(patient.id),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['patients'] });
      if (res.inviteSent) {
        toast.success(`Convite enviado para ${patient.email}.`);
      } else {
        toast.error('Paciente confirmado, mas houve falha no envio do e-mail. Tente reenviar.');
      }
    },
    onError: () => toast.error('Não foi possível confirmar e enviar o convite.'),
  });

  const resendMutation = useMutation({
    mutationFn: () => patientsApiService.resendPatientInvite(patient.id),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['patients'] });
      if (res.inviteSent) {
        toast.success(`Novo convite enviado para ${patient.email}. Links anteriores invalidados.`);
      } else {
        toast.error('Falha ao reenviar convite. Tente novamente.');
      }
    },
    onError: () => toast.error('Não foi possível reenviar o convite.'),
  });

  if (patient.activationStatus === 'ACTIVE') {
    return null;
  }

  if (patient.activationStatus === 'PENDING_CONFIRMATION') {
    return (
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Badge variant="outline" className="border-amber-500/50 text-amber-700 bg-amber-500/10">
          Aguardando confirmação (criado pela IA)
        </Badge>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={confirmMutation.isPending}
          onClick={() => confirmMutation.mutate()}
        >
          <MailCheck className="h-3.5 w-3.5 mr-1" />
          {confirmMutation.isPending ? 'Enviando...' : 'Confirmar e enviar convite'}
        </Button>
      </div>
    );
  }

  const latestStatus = patient.latestInvite?.status;
  const label =
    latestStatus === 'SEND_FAILED'
      ? 'Falha no envio do convite'
      : latestStatus === 'EXPIRED'
        ? 'Convite expirado'
        : 'Convite enviado';

  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <Badge variant={latestStatus === 'SEND_FAILED' ? 'destructive' : 'secondary'}>
        {label}
      </Badge>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        disabled={resendMutation.isPending}
        onClick={() => resendMutation.mutate()}
      >
        <RefreshCw className="h-3.5 w-3.5 mr-1" />
        {resendMutation.isPending ? 'Reenviando...' : 'Reenviar convite'}
      </Button>
    </div>
  );
};
