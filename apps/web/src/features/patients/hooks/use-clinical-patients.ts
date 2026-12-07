import { useQuery } from '@tanstack/react-query';
import { patientsApiService } from '../services/patients-api.service';

export const CLINICAL_PATIENTS_QUERY_KEY = ['patients', 'context-options'] as const;

export function useClinicalPatients(enabled: boolean) {
  return useQuery({
    queryKey: CLINICAL_PATIENTS_QUERY_KEY,
    queryFn: () => patientsApiService.listContextOptions(),
    enabled,
  });
}
