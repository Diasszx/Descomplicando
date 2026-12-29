import { UserCheck, X, Lock, Stethoscope } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useClinicalContext } from '../context/clinical-context';
import { useClinicalPatients } from '../hooks/use-clinical-patients';
import { formatPatientAgeLabel } from '../types';

export interface ActivePatientBannerProps {
  locked?: boolean;
  showSelectorWhenEmpty?: boolean;
}

export function ActivePatientBanner({
  locked = false,
  showSelectorWhenEmpty = false,
}: ActivePatientBannerProps) {
  const { session } = useAuth();
  const { selectedPatient, selectPatient, clearPatient } = useClinicalContext();
  const canManagePatients =
    session?.user.role === 'PROFISSIONAL' || session?.user.role === 'AUTONOMO';
  const patientsQuery = useClinicalPatients(canManagePatients && !locked);

  if (!canManagePatients) {
    return null;
  }

  if (!selectedPatient && !showSelectorWhenEmpty) {
    return null;
  }

  if (selectedPatient) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-highlight/60 bg-card px-4 py-3 text-foreground shadow-md"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <UserCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Atendimento Presencial Ativo
            </p>
            <p className="text-sm font-bold text-foreground">
              Atendendo: {selectedPatient.name}
              {selectedPatient.birthDate ? (
                <span className="font-normal text-muted-foreground">
                  {' '}
                  ({formatPatientAgeLabel(selectedPatient.birthDate)})
                </span>
              ) : null}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {locked ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Contexto bloqueado durante a partida
            </span>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearPatient}
              aria-label={`Encerrar atendimento de ${selectedPatient.name}`}
            >
              <X className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Voltar ao modo teste
            </Button>
          )}
        </div>
      </div>
    );
  }

  const patients = patientsQuery.data?.items ?? [];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-card-foreground">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-foreground">
          <Stethoscope className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Modo Teste Profissional
          </p>
          <p className="text-sm text-foreground">
            Partidas jogadas agora serão salvas no seu perfil de testes.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="clinical-patient-select" className="sr-only">
          Selecionar paciente para atendimento presencial
        </label>
        <select
          id="clinical-patient-select"
          value=""
          disabled={patientsQuery.isLoading || patients.length === 0}
          onChange={(event) => {
            const chosen = patients.find((item) => item.id === event.target.value);
            if (chosen) {
              selectPatient({ id: chosen.id, name: chosen.name, ageGroup: chosen.ageGroup });
            }
          }}
          className="h-9 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">
            {patientsQuery.isLoading
              ? 'Carregando pacientes...'
              : patients.length === 0
                ? 'Nenhum paciente vinculado'
                : 'Selecionar paciente...'}
          </option>
          {patients.map((patient) => (
            <option key={patient.id} value={patient.id}>
              {patient.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
