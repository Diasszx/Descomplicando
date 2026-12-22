import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api/api_providers.dart';
import '../../../core/api/generated/api.dart';

/// Repositório oficial do módulo de jogos no app mobile.
/// Consome estritamente o [GamesClient] gerado a partir de `apps/api/openapi.json`.
class GamesRepository {
  const GamesRepository(this._client);

  final GamesClient _client;

  Future<GameCatalogResponseDto> listCatalog() {
    return _client.listGamesCatalog();
  }

  Future<GameDetailResponseDto> getGameBySlug(String slug) {
    return _client.getGameBySlug(slug: slug);
  }

  Future<StartGameSessionResponseDto> startSession({
    required String gameId,
    required String levelId,
  }) {
    return _client.startGameSession(
      body: StartGameSessionRequestDto(
        gameId: gameId,
        levelId: levelId,
      ),
    );
  }

  Future<GameAttemptResponseDto> recordAttempt({
    required String sessionId,
    required RecordGameAttemptRequestDto attempt,
  }) {
    return _client.recordGameAttempt(
      sessionId: sessionId,
      body: attempt,
    );
  }

  Future<GameSessionSummaryDto> finishSession({
    required String sessionId,
    required FinishGameSessionRequestDtoStatus status,
  }) {
    return _client.finishGameSession(
      sessionId: sessionId,
      body: FinishGameSessionRequestDto(status: status),
    );
  }

  Future<GameSessionHistoryResponseDto> listHistory({int limit = 20}) {
    return _client.listGameSessionHistory(limit: limit);
  }
}

final gamesRepositoryProvider = Provider<GamesRepository>((ref) {
  final client = ref.watch(gamesClientProvider);
  return GamesRepository(client);
});
