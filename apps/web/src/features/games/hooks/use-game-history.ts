import { useQuery } from '@tanstack/react-query';
import { gamesApiService } from '../services/games-api.service';

export function getGameHistoryQueryKey(patientId?: string) {
  return ['games', 'history', patientId ?? null] as const;
}

export function useGameHistory(patientId?: string, limit = 20) {
  return useQuery({
    queryKey: getGameHistoryQueryKey(patientId),
    queryFn: () => gamesApiService.listHistory(patientId, limit),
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
