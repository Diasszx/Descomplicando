import { useQuery } from '@tanstack/react-query';
import { patientsApiService } from '../services/patients-api.service';

export const PATIENTS_LIST_QUERY_KEY = ['patients', 'list'] as const;

export function usePatients(enabled = true) {
  return useQuery({
    queryKey: PATIENTS_LIST_QUERY_KEY,
    queryFn: () => patientsApiService.listPatients(),
    enabled,
  });
}
