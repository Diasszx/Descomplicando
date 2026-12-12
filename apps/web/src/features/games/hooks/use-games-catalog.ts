import { useQuery } from '@tanstack/react-query';
import { gamesApiService } from '../services/games-api.service';

export const GAMES_CATALOG_QUERY_KEY = ['games', 'catalog'] as const;

export function useGamesCatalog() {
  return useQuery({
    queryKey: GAMES_CATALOG_QUERY_KEY,
    queryFn: () => gamesApiService.listCatalog(),
  });
}
