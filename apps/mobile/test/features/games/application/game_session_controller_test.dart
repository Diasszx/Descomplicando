import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/core/api/generated/api.dart';
import 'package:fono_mobile/features/games/application/game_session_controller.dart';
import 'package:fono_mobile/features/games/data/games_repository.dart';
import 'package:fono_mobile/features/games/domain/game_session_state.dart';

import '../games_test_fakes.dart';

void main() {
  group('GameSessionController', () {
    test('inicia sessão, aguarda flush das tentativas pendentes e encerra como completed', () async {
      final attemptGate = Completer<void>();
      final repo = FakeGamesRepository()
        ..onRecordAttempt = (_) => attemptGate.future;

      final container = ProviderContainer(
        overrides: [
          gamesRepositoryProvider.overrideWithValue(repo),
        ],
      );
      addTearDown(container.dispose);

      final game = buildSampleGameDetail();
      final level = game.levels.first;
      final notifier = container.read(gameSessionControllerProvider.notifier);

      final started = await notifier.startSession(game: game, level: level);
      expect(started, isTrue);
      expect(
        container.read(gameSessionControllerProvider).phase,
        GameSessionPhase.playing,
      );

      notifier.recordAttempt(
        const RecordGameAttemptRequestDto(
          sequenceOrder: 1,
          roundNumber: 1,
          stimulusId: 'stim-1',
          stimulusLabel: 'Gato',
          selectedOptionId: 'opt-ok-1',
          selectedOptionLabel: 'Gato',
          isCorrect: true,
          reactionTimeMs: 420,
        ),
      );

      final finishFuture = notifier.finishSession(
        FinishGameSessionRequestDtoStatus.completed,
      );

      // Enquanto a tentativa não terminou, finish ainda não pode ter sido disparado.
      expect(repo.finishStatuses, isEmpty);

      attemptGate.complete();
      final summary = await finishFuture;

      expect(summary, isNotNull);
      expect(repo.recordedAttempts.length, 1);
      expect(
        repo.finishStatuses,
        <FinishGameSessionRequestDtoStatus>[
          FinishGameSessionRequestDtoStatus.completed,
        ],
      );
      expect(
        container.read(gameSessionControllerProvider).phase,
        GameSessionPhase.completed,
      );
    });

    test('permite retry seguro quando finishSession falha por erro de rede', () async {
      final repo = FakeGamesRepository()
        ..finishError = buildDioError(503, message: 'Serviço indisponível');

      final container = ProviderContainer(
        overrides: [
          gamesRepositoryProvider.overrideWithValue(repo),
        ],
      );
      addTearDown(container.dispose);

      final game = buildSampleGameDetail();
      final notifier = container.read(gameSessionControllerProvider.notifier);

      await notifier.startSession(game: game, level: game.levels.first);
      final failedSummary = await notifier.finishSession(
        FinishGameSessionRequestDtoStatus.completed,
      );

      expect(failedSummary, isNull);
      final errorState = container.read(gameSessionControllerProvider);
      expect(errorState.phase, GameSessionPhase.error);
      expect(
        errorState.pendingFinishStatus,
        FinishGameSessionRequestDtoStatus.completed,
      );

      repo.finishError = null;
      final retriedSummary = await notifier.retryPendingFinish();
      expect(retriedSummary, isNotNull);
      expect(
        container.read(gameSessionControllerProvider).phase,
        GameSessionPhase.completed,
      );
    });

    test('marca isAccessRevoked quando startSession retorna 403', () async {
      final repo = FakeGamesRepository()
        ..startSessionError = buildDioError(
          403,
          message: 'Este jogo não está liberado no seu plano terapêutico ativo.',
        );

      final container = ProviderContainer(
        overrides: [
          gamesRepositoryProvider.overrideWithValue(repo),
        ],
      );
      addTearDown(container.dispose);

      final game = buildSampleGameDetail();
      final notifier = container.read(gameSessionControllerProvider.notifier);

      final started = await notifier.startSession(
        game: game,
        level: game.levels.first,
      );

      expect(started, isFalse);
      final state = container.read(gameSessionControllerProvider);
      expect(state.phase, GameSessionPhase.error);
      expect(state.isAccessRevoked, isTrue);
    });
  });
}
