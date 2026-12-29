import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/features/auth/hooks/use-auth';

export interface SelectedClinicalPatient {
  id: string;
  name: string;
  ageGroup: string;
  birthDate?: string | undefined;
}

interface ClinicalContextValue {
  selectedPatient: SelectedClinicalPatient | null;
  selectPatient: (patient: SelectedClinicalPatient) => void;
  clearPatient: () => void;
}

const ClinicalContext = createContext<ClinicalContextValue | undefined>(undefined);

interface ClinicalContextProviderProps {
  children: ReactNode;
}

export function ClinicalContextProvider({ children }: ClinicalContextProviderProps) {
  const { session } = useAuth();
  const [selectedPatient, setSelectedPatient] = useState<SelectedClinicalPatient | null>(null);

  // Limpa contexto clínico automaticamente se o usuário sair ou não puder gerenciar pacientes
  useEffect(() => {
    if (!session || (session.user.role !== 'PROFISSIONAL' && session.user.role !== 'AUTONOMO')) {
      setSelectedPatient(null);
    }
  }, [session]);

  const selectPatient = useCallback((patient: SelectedClinicalPatient) => {
    setSelectedPatient(patient);
  }, []);

  const clearPatient = useCallback(() => {
    setSelectedPatient(null);
  }, []);

  const value = useMemo<ClinicalContextValue>(
    () => ({
      selectedPatient,
      selectPatient,
      clearPatient,
    }),
    [selectedPatient, selectPatient, clearPatient],
  );

  return <ClinicalContext.Provider value={value}>{children}</ClinicalContext.Provider>;
}

export function useClinicalContext(): ClinicalContextValue {
  const ctx = useContext(ClinicalContext);
  if (!ctx) {
    throw new Error('useClinicalContext deve ser usado dentro de ClinicalContextProvider.');
  }
  return ctx;
}

export function useOptionalClinicalContext(): ClinicalContextValue | null {
  return useContext(ClinicalContext) ?? null;
}
