import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api/generated/api.dart';
import '../data/games_repository.dart';

/// Catálogo oficial de jogos liberados para o usuário autenticado (`GET /games`).
final gamesCatalogProvider =
    FutureProvider.autoDispose<List<GameCatalogResponseDtoItemsItem>>(
  (ref) async {
    final repository = ref.watch(gamesRepositoryProvider);
    final response = await repository.listCatalog();
    return response.items;
  },
  retry: (_, _) => null,
);

/// Detalhes e níveis de um jogo específico (`GET /games/{slug}`).
final gameDetailProvider =
    FutureProvider.autoDispose.family<GameDetailResponseDto, String>(
  (ref, slug) async {
    final repository = ref.watch(gamesRepositoryProvider);
    return repository.getGameBySlug(slug);
  },
  retry: (_, _) => null,
);

/// Histórico cronológico de sessões do usuário autenticado (`GET /games/sessions/history`).
final gameHistoryProvider =
    FutureProvider.autoDispose<List<GameSessionHistoryResponseDtoItemsItem>>(
  (ref) async {
    final repository = ref.watch(gamesRepositoryProvider);
    final response = await repository.listHistory(limit: 30);
    return response.items;
  },
  retry: (_, _) => null,
);
