import {
  ClinicalPatientsContextResponseSchema,
  type ClinicalPatientsContextResponse,
} from '@fono/shared';
import { apiClient } from '@/lib/api-client';

export const patientsApiService = {
  async listContextOptions(): Promise<ClinicalPatientsContextResponse> {
    const response = await apiClient.get<unknown>('/patients/context-options');
    return ClinicalPatientsContextResponseSchema.parse(response.data);
  },
};
