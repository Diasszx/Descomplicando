import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UpdatePatientRequest } from '@fono/shared';
import { patientsApiService } from '../services/patients-api.service';
import { PATIENTS_LIST_QUERY_KEY } from './use-patients';
import { CLINICAL_PATIENTS_QUERY_KEY } from './use-clinical-patients';

export interface UpdatePatientVariables {
  patientId: string;
  data: UpdatePatientRequest;
}

export function useUpdatePatient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ patientId, data }: UpdatePatientVariables) =>
      patientsApiService.updatePatient(patientId, data),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PATIENTS_LIST_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: CLINICAL_PATIENTS_QUERY_KEY }),
      ]);
    },
  });
}
