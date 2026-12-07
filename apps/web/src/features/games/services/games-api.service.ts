import {
  GameAttemptResponseSchema,
  GameCatalogResponseSchema,
  GameDetailResponseSchema,
  GameSessionDetailSchema,
  GameSessionHistoryResponseSchema,
  GameSessionSummarySchema,
  StartGameSessionResponseSchema,
  type FinishGameSessionRequest,
  type GameAttemptResponse,
  type GameCatalogResponse,
  type GameDetailResponse,
  type GameSessionDetail,
  type GameSessionHistoryResponse,
  type GameSessionSummary,
  type RecordGameAttemptRequest,
  type StartGameSessionRequest,
  type StartGameSessionResponse,
} from '@fono/shared';
import { apiClient } from '@/lib/api-client';
import { webEnv } from '@/lib/env';

export const gamesApiService = {
  async listCatalog(): Promise<GameCatalogResponse> {
    const response = await apiClient.get<unknown>('/games');
    return GameCatalogResponseSchema.parse(response.data);
  },

  async getGameBySlug(slug: string, patientId?: string): Promise<GameDetailResponse> {
    const response = await apiClient.get<unknown>(`/games/${encodeURIComponent(slug)}`, {
      params: patientId ? { patientId } : undefined,
    });
    return GameDetailResponseSchema.parse(response.data);
  },

  async startSession(payload: StartGameSessionRequest): Promise<StartGameSessionResponse> {
    const response = await apiClient.post<unknown>('/games/sessions', payload);
    return StartGameSessionResponseSchema.parse(response.data);
  },

  async recordAttempt(
    sessionId: string,
    payload: RecordGameAttemptRequest,
  ): Promise<GameAttemptResponse> {
    const response = await apiClient.post<unknown>(
      `/games/sessions/${encodeURIComponent(sessionId)}/attempts`,
      payload,
    );
    return GameAttemptResponseSchema.parse(response.data);
  },

  async finishSession(
    sessionId: string,
    payload: FinishGameSessionRequest,
  ): Promise<GameSessionSummary> {
    const response = await apiClient.patch<unknown>(
      `/games/sessions/${encodeURIComponent(sessionId)}/finish`,
      payload,
    );
    return GameSessionSummarySchema.parse(response.data);
  },

  finishSessionKeepalive(sessionId: string, bearerToken: string | null): void {
    const baseUrl = webEnv.VITE_API_URL.replace(/\/+$/, '');
    const url = `${baseUrl}/games/sessions/${encodeURIComponent(sessionId)}/finish`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (bearerToken) {
      headers.Authorization = `Bearer ${bearerToken}`;
    }

    void fetch(url, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status: 'ABANDONED' }),
      keepalive: true,
    }).catch(() => {
      // Best-effort em pagehide/unload
    });
  },

  async listHistory(patientId?: string, limit = 20): Promise<GameSessionHistoryResponse> {
    const response = await apiClient.get<unknown>('/games/sessions/history', {
      params: {
        ...(patientId ? { patientId } : {}),
        limit,
      },
    });
    return GameSessionHistoryResponseSchema.parse(response.data);
  },

  async getSessionDetail(sessionId: string): Promise<GameSessionDetail> {
    const response = await apiClient.get<unknown>(
      `/games/sessions/${encodeURIComponent(sessionId)}`,
    );
    return GameSessionDetailSchema.parse(response.data);
  },
};
