import {
  ActiveVoiceTmfPrescriptionResponseSchema,
  VoiceTmfAttemptSummarySchema,
  VoiceTmfPrescriptionSchema,
  VoiceTmfSessionDetailSchema,
  VoiceTmfSessionHistoryResponseSchema,
  StartVoiceTmfSessionResponseSchema,
  type ActiveVoiceTmfPrescriptionResponse,
  type CreateVoiceTmfPrescriptionRequest,
  type FinishVoiceTmfSessionRequest,
  type RecordVoiceTmfAttemptRequest,
  type StartVoiceTmfSessionRequest,
  type StartVoiceTmfSessionResponse,
  type VoiceTmfAttemptSummary,
  type VoiceTmfPrescription,
  type VoiceTmfSessionDetail,
  type VoiceTmfSessionHistoryResponse,
} from '@fono/shared';
import { apiClient } from '@/lib/api-client';

export const voiceTmfApiService = {
  async savePrescription(
    payload: CreateVoiceTmfPrescriptionRequest,
  ): Promise<VoiceTmfPrescription> {
    const { data } = await apiClient.put('/voice/tmf/prescriptions', payload);
    return VoiceTmfPrescriptionSchema.parse(data);
  },

  async getActivePrescription(patientId?: string): Promise<ActiveVoiceTmfPrescriptionResponse> {
    const params = patientId ? { patientId } : undefined;
    const { data } = await apiClient.get('/voice/tmf/prescriptions/active', { params });
    return ActiveVoiceTmfPrescriptionResponseSchema.parse(data);
  },

  async startSession(payload: StartVoiceTmfSessionRequest): Promise<StartVoiceTmfSessionResponse> {
    const { data } = await apiClient.post('/voice/tmf/sessions', payload);
    return StartVoiceTmfSessionResponseSchema.parse(data);
  },

  async recordAttempt(
    sessionId: string,
    payload: RecordVoiceTmfAttemptRequest,
  ): Promise<VoiceTmfAttemptSummary> {
    const { data } = await apiClient.post(`/voice/tmf/sessions/${sessionId}/attempts`, payload);
    return VoiceTmfAttemptSummarySchema.parse(data);
  },

  async finishSession(
    sessionId: string,
    payload: FinishVoiceTmfSessionRequest,
  ): Promise<VoiceTmfSessionDetail> {
    const { data } = await apiClient.patch(`/voice/tmf/sessions/${sessionId}/finish`, payload);
    return VoiceTmfSessionDetailSchema.parse(data);
  },

  async listHistory(patientId?: string, limit = 20): Promise<VoiceTmfSessionHistoryResponse> {
    const params: Record<string, string | number> = { limit };
    if (patientId) {
      params.patientId = patientId;
    }
    const { data } = await apiClient.get('/voice/tmf/sessions/history', { params });
    return VoiceTmfSessionHistoryResponseSchema.parse(data);
  },

  async getSessionDetail(sessionId: string): Promise<VoiceTmfSessionDetail> {
    const { data } = await apiClient.get(`/voice/tmf/sessions/${sessionId}`);
    return VoiceTmfSessionDetailSchema.parse(data);
  },

  async fetchAttemptAudioBlob(attemptId: string): Promise<Blob> {
    const { data } = await apiClient.get<Blob>(`/voice/tmf/attempts/${attemptId}/audio`, {
      responseType: 'blob',
    });
    return data;
  },
};
