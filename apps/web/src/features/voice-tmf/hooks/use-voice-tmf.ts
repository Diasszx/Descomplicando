import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateVoiceTmfPrescriptionRequest,
  FinishVoiceTmfSessionRequest,
  RecordVoiceTmfAttemptRequest,
  StartVoiceTmfSessionRequest,
} from '@fono/shared';
import { voiceTmfApiService } from '../services/voice-tmf-api.service';

export function getActiveTmfPrescriptionQueryKey(patientId?: string) {
  return ['voice-tmf', 'active-prescription', patientId ?? 'self'] as const;
}

export function getVoiceTmfHistoryQueryKey(patientId?: string) {
  return ['voice-tmf', 'history', patientId ?? null] as const;
}

export function useActiveVoiceTmfPrescription(patientId?: string, enabled = true) {
  return useQuery({
    queryKey: getActiveTmfPrescriptionQueryKey(patientId),
    queryFn: () => voiceTmfApiService.getActivePrescription(patientId),
    enabled,
  });
}

export function useVoiceTmfHistory(patientId?: string, limit = 20, enabled = true) {
  return useQuery({
    queryKey: getVoiceTmfHistoryQueryKey(patientId),
    queryFn: () => voiceTmfApiService.listHistory(patientId, limit),
    enabled,
  });
}

export function useVoiceTmfSessionDetail(sessionId: string | null) {
  return useQuery({
    queryKey: ['voice-tmf', 'session-detail', sessionId],
    queryFn: () => {
      if (!sessionId) throw new Error('sessionId obrigatório');
      return voiceTmfApiService.getSessionDetail(sessionId);
    },
    enabled: Boolean(sessionId),
  });
}

export function useSaveVoiceTmfPrescription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateVoiceTmfPrescriptionRequest) =>
      voiceTmfApiService.savePrescription(payload),
    onSuccess: (prescription) => {
      queryClient.setQueryData(getActiveTmfPrescriptionQueryKey(prescription.patientId), {
        prescription,
      });
    },
  });
}

export function useStartVoiceTmfSession() {
  return useMutation({
    mutationFn: (payload: StartVoiceTmfSessionRequest) => voiceTmfApiService.startSession(payload),
  });
}

export function useRecordVoiceTmfAttempt() {
  return useMutation({
    mutationFn: ({
      sessionId,
      payload,
    }: {
      sessionId: string;
      payload: RecordVoiceTmfAttemptRequest;
    }) => voiceTmfApiService.recordAttempt(sessionId, payload),
  });
}

export function useFinishVoiceTmfSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      sessionId,
      payload,
    }: {
      sessionId: string;
      payload: FinishVoiceTmfSessionRequest;
    }) => voiceTmfApiService.finishSession(sessionId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['voice-tmf', 'history'] });
    },
  });
}
