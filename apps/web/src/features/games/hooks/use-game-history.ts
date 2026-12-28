import { useQuery } from '@tanstack/react-query';
import { gamesApiService } from '../services/games-api.service';

export function getGameHistoryQueryKey(patientId?: string, limit?: number) {
  return limit !== undefined
    ? (['games', 'history', patientId ?? null, limit] as const)
    : (['games', 'history', patientId ?? null] as const);
}

export function useGameHistory(patientId?: string, limit = 20, enabled = true) {
  return useQuery({
    queryKey: getGameHistoryQueryKey(patientId, limit),
    queryFn: () => gamesApiService.listHistory(patientId, limit),
    enabled,
  });
}

export function useGameSessionDetail(sessionId: string | null) {
  return useQuery({
    queryKey: ['games', 'session-detail', sessionId],
    queryFn: () => {
      if (!sessionId) {
        throw new Error('sessionId obrigatório');
      }
      return gamesApiService.getSessionDetail(sessionId);
    },
    enabled: Boolean(sessionId),
  });
}
