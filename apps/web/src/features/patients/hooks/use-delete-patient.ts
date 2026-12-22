import { useMutation, useQueryClient } from '@tanstack/react-query';
import { patientsApiService } from '../services/patients-api.service';
import { PATIENTS_LIST_QUERY_KEY } from './use-patients';
import { CLINICAL_PATIENTS_QUERY_KEY } from './use-clinical-patients';

export function useDeletePatient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (patientId: string) => patientsApiService.deletePatient(patientId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PATIENTS_LIST_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: CLINICAL_PATIENTS_QUERY_KEY }),
      ]);
    },
  });
}
