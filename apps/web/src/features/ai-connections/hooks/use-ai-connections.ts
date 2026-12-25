import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { OAuthConsentDecisionRequest } from '@fono/shared';
import { aiConnectionsService } from '../services/ai-connections.service';

export const AI_CONNECTIONS_QUERY_KEY = ['ai-connections'] as const;

export function useConsentRequest(requestId: string | null) {
  return useQuery({
    queryKey: ['oauth-consent-request', requestId],
    queryFn: () => aiConnectionsService.getConsentRequest(requestId!),
    enabled: Boolean(requestId),
    retry: false,
  });
}

export function useSubmitConsentDecision(requestId: string) {
  return useMutation({
    mutationFn: (payload: OAuthConsentDecisionRequest) =>
      aiConnectionsService.submitConsentDecision(requestId, payload),
  });
}

export function useAiConnections(includeEnded = true) {
  return useQuery({
    queryKey: [...AI_CONNECTIONS_QUERY_KEY, includeEnded],
    queryFn: () => aiConnectionsService.listConnections(includeEnded),
  });
}

export function useRevokeAiConnection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (connectionId: string) =>
      aiConnectionsService.revokeConnection(connectionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: AI_CONNECTIONS_QUERY_KEY });
    },
  });
}

export function useAiConnectionAudit(connectionId: string | null, page = 1) {
  return useQuery({
    queryKey: ['ai-connection-audit', connectionId, page],
    queryFn: () => aiConnectionsService.listAuditLogs(connectionId!, page, 20),
    enabled: Boolean(connectionId),
  });
}
