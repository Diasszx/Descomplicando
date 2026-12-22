import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/api/generated/api.dart';
import '../data/games_repository.dart';
import '../domain/game_error_mapper.dart';
import '../domain/game_session_state.dart';
import 'games_providers.dart';

/// Controla o ciclo completo de uma sessão de jogo no mobile:
/// start -> recordAttempt (com rastreamento de futures pendentes) -> flush -> finish (com retry).
class GameSessionController extends Notifier<GameSessionUiState> {
  final List<Future<void>> _inFlightAttempts = <Future<void>>[];
  String? _activeGameSlug;
  String? _activeGameId;

  @override
  GameSessionUiState build() {
    ref.onDispose(_inFlightAttempts.clear);
    return const GameSessionUiState();
  }

  Future<bool> startSession({
    required GameDetailResponseDto game,
    required GameDetailResponseDtoLevelsItem level,
  }) async {
    _activeGameSlug = game.slug;
    _activeGameId = game.id;
    _inFlightAttempts.clear();

    state = GameSessionUiState(
      phase: GameSessionPhase.starting,
      selectedLevel: level,
    );

    try {
      final repository = ref.read(gamesRepositoryProvider);
      final response = await repository.startSession(
        gameId: game.id,
        levelId: level.id,
      );

      state = state.copyWith(
        phase: GameSessionPhase.playing,
        activeSessionId: response.sessionId,
        clearErrorMessage: true,
        isAccessRevoked: false,
      );
      return true;
    } catch (error) {
      final info = GameErrorMapper.map(error);
      if (info.isAccessRevoked) {
        ref.invalidate(gamesCatalogProvider);
      }
      state = state.copyWith(
        phase: GameSessionPhase.error,
        errorMessage: info.message,
        isAccessRevoked: info.isAccessRevoked,
      );
      return false;
    }
  }

  void recordAttempt(RecordGameAttemptRequestDto attempt) {
    final sessionId = state.activeSessionId;
    if (sessionId == null || state.phase != GameSessionPhase.playing) {
      return;
    }

    final repository = ref.read(gamesRepositoryProvider);
    state = state.copyWith(
      pendingAttemptsCount: state.pendingAttemptsCount + 1,
    );

    late final Future<void> trackedFuture;
    trackedFuture = repository
        .recordAttempt(sessionId: sessionId, attempt: attempt)
        .then<void>((_) {})
        .catchError((Object error) {
      // Falha pontual em uma tentativa não deve congelar a criança durante a rodada.
    }).whenComplete(() {
      _inFlightAttempts.remove(trackedFuture);
      if (state.pendingAttemptsCount > 0) {
        state = state.copyWith(
          pendingAttemptsCount: state.pendingAttemptsCount - 1,
        );
      }
    });

    _inFlightAttempts.add(trackedFuture);
  }

  Future<GameSessionSummaryDto?> finishSession(
    FinishGameSessionRequestDtoStatus status,
  ) async {
    final sessionId = state.activeSessionId;
    if (sessionId == null) {
      return null;
    }

    state = state.copyWith(
      phase: GameSessionPhase.finishing,
      pendingFinishStatus: status,
      clearErrorMessage: true,
    );

    // Aguarda flush de todas as tentativas pendentes antes de consolidar telemetria no servidor.
    if (_inFlightAttempts.isNotEmpty) {
      await Future.wait(List<Future<void>>.of(_inFlightAttempts));
    }

    try {
      final repository = ref.read(gamesRepositoryProvider);
      final summary = await repository.finishSession(
        sessionId: sessionId,
        status: status,
      );

      final slug = _activeGameSlug;
      if (slug != null) {
        ref.invalidate(gameDetailProvider(slug));
      }
      ref.invalidate(gameHistoryProvider);

      state = state.copyWith(
        phase: status == FinishGameSessionRequestDtoStatus.completed
            ? GameSessionPhase.completed
            : GameSessionPhase.idle,
        summary: summary,
        clearPendingFinishStatus: true,
        clearActiveSessionId: true,
      );
      return summary;
    } catch (error) {
      final info = GameErrorMapper.map(error);
      state = state.copyWith(
        phase: GameSessionPhase.error,
        errorMessage: info.message,
        isAccessRevoked: info.isAccessRevoked,
      );
      return null;
    }
  }

  Future<GameSessionSummaryDto?> retryPendingFinish() {
    final pending = state.pendingFinishStatus;
    if (pending == null) {
      return Future<GameSessionSummaryDto?>.value(null);
    }
    return finishSession(pending);
  }

  Future<bool> restartCurrentLevel() {
    final level = state.selectedLevel;
    final slug = _activeGameSlug;
    final gameId = _activeGameId;
    if (level == null || slug == null || gameId == null) {
      return Future<bool>.value(false);
    }

    // Reutiliza o próprio id/slug mínimos via repositório mantendo o level selecionado.
    _inFlightAttempts.clear();
    state = GameSessionUiState(
      phase: GameSessionPhase.starting,
      selectedLevel: level,
    );
    return _startByIds(gameId: gameId, level: level);
  }

  Future<bool> _startByIds({
    required String gameId,
    required GameDetailResponseDtoLevelsItem level,
  }) async {
    try {
      final repository = ref.read(gamesRepositoryProvider);
      final response = await repository.startSession(
        gameId: gameId,
        levelId: level.id,
      );
      state = state.copyWith(
        phase: GameSessionPhase.playing,
        activeSessionId: response.sessionId,
        clearSummary: true,
        clearErrorMessage: true,
        isAccessRevoked: false,
      );
      return true;
    } catch (error) {
      final info = GameErrorMapper.map(error);
      state = state.copyWith(
        phase: GameSessionPhase.error,
        errorMessage: info.message,
        isAccessRevoked: info.isAccessRevoked,
      );
      return false;
    }
  }

  void reset() {
    _inFlightAttempts.clear();
    state = const GameSessionUiState();
  }
}

final gameSessionControllerProvider =
    NotifierProvider.autoDispose<GameSessionController, GameSessionUiState>(
  GameSessionController.new,
);
