import {
  ClinicalPatientsContextResponseSchema,
  CreatePatientResponseSchema,
  PatientsListResponseSchema,
  type ClinicalPatientsContextResponse,
  type CreatePatientRequest,
  type CreatePatientResponse,
  type PatientsListResponse,
} from '@fono/shared';
import { apiClient } from '@/lib/api-client';

export const patientsApiService = {
  async listPatients(): Promise<PatientsListResponse> {
    const response = await apiClient.get<unknown>('/patients');
    return PatientsListResponseSchema.parse(response.data);
  },

  async createPatient(input: CreatePatientRequest): Promise<CreatePatientResponse> {
    const response = await apiClient.post<unknown>('/patients', input);
    return CreatePatientResponseSchema.parse(response.data);
  },

  async listContextOptions(): Promise<ClinicalPatientsContextResponse> {
    const response = await apiClient.get<unknown>('/patients/context-options');
    return ClinicalPatientsContextResponseSchema.parse(response.data);
  },
};
