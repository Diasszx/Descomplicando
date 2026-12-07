import { useQuery } from '@tanstack/react-query';
import { gamesApiService } from '../services/games-api.service';

export function getGameDetailQueryKey(slug: string, patientId?: string) {
  return ['games', 'detail', slug, patientId ?? null] as const;
}

export function useGameDetail(slug: string, patientId?: string) {
  return useQuery({
    queryKey: getGameDetailQueryKey(slug, patientId),
    queryFn: () => gamesApiService.getGameBySlug(slug, patientId),
    enabled: Boolean(slug),
  });
}
