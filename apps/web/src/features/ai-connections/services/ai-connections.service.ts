import {
  AiConnectionAuditListResponseSchema,
  AiConnectionsListResponseSchema,
  OAuthConsentDecisionResponseSchema,
  OAuthConsentRequestDetailsSchema,
  type AiConnectionAuditListResponse,
  type AiConnectionsListResponse,
  type OAuthConsentDecisionRequest,
  type OAuthConsentDecisionResponse,
  type OAuthConsentRequestDetails,
} from '@fono/shared';
import { apiClient } from '@/lib/api-client';

export const aiConnectionsService = {
  async getConsentRequest(requestId: string): Promise<OAuthConsentRequestDetails> {
    const response = await apiClient.get<unknown>(`/oauth/consent-requests/${requestId}`);
    return OAuthConsentRequestDetailsSchema.parse(response.data);
  },

  async submitConsentDecision(
    requestId: string,
    payload: OAuthConsentDecisionRequest,
  ): Promise<OAuthConsentDecisionResponse> {
    const response = await apiClient.post<unknown>(
      `/oauth/consent-requests/${requestId}/decision`,
      payload,
    );
    return OAuthConsentDecisionResponseSchema.parse(response.data);
  },

  async listConnections(includeEnded = true): Promise<AiConnectionsListResponse> {
    const response = await apiClient.get<unknown>('/ai-connections', {
      params: { includeEnded: String(includeEnded) },
    });
    return AiConnectionsListResponseSchema.parse(response.data);
  },

  async revokeConnection(connectionId: string): Promise<void> {
    await apiClient.delete(`/ai-connections/${connectionId}`);
  },

  async listAuditLogs(
    connectionId: string,
    page = 1,
    pageSize = 20,
  ): Promise<AiConnectionAuditListResponse> {
    const response = await apiClient.get<unknown>(`/ai-connections/${connectionId}/audit`, {
      params: { page, pageSize },
    });
    return AiConnectionAuditListResponseSchema.parse(response.data);
  },
};
