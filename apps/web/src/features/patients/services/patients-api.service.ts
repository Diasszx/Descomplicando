import {
  ClinicalPatientsContextResponseSchema,
  CreatePatientResponseSchema,
  PatientInviteActionResponseSchema,
  PatientsListResponseSchema,
  UpdatePatientResponseSchema,
  type ClinicalPatientsContextResponse,
  type ConfirmPatientInviteRequest,
  type CreatePatientRequest,
  type CreatePatientResponse,
  type PatientInviteActionResponse,
  type PatientsListResponse,
  type UpdatePatientRequest,
  type UpdatePatientResponse,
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

  async updatePatient(
    patientId: string,
    input: UpdatePatientRequest,
  ): Promise<UpdatePatientResponse> {
    const response = await apiClient.patch<unknown>(`/patients/${patientId}`, input);
    return UpdatePatientResponseSchema.parse(response.data);
  },

  async deletePatient(patientId: string): Promise<void> {
    await apiClient.delete(`/patients/${patientId}`);
  },

  async listContextOptions(): Promise<ClinicalPatientsContextResponse> {
    const response = await apiClient.get<unknown>('/patients/context-options');
    return ClinicalPatientsContextResponseSchema.parse(response.data);
  },

  async confirmPatientInvite(
    patientId: string,
    payload: ConfirmPatientInviteRequest = {},
  ): Promise<PatientInviteActionResponse> {
    const response = await apiClient.post<unknown>(
      `/patients/${patientId}/invite/confirm`,
      payload,
    );
    return PatientInviteActionResponseSchema.parse(response.data);
  },

  async resendPatientInvite(patientId: string): Promise<PatientInviteActionResponse> {
    const response = await apiClient.post<unknown>(`/patients/${patientId}/invite/resend`);
    return PatientInviteActionResponseSchema.parse(response.data);
  },
};
