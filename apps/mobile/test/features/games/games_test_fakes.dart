import 'package:dio/dio.dart';
import 'package:fono_mobile/core/api/generated/api.dart';
import 'package:fono_mobile/core/audio/feedback_sounds_service.dart';
import 'package:fono_mobile/core/audio/game_audio_player.dart';
import 'package:fono_mobile/features/games/data/games_repository.dart';

class FakeGameAudioPlayer implements GameAudioPlayer {
  final List<String> playedUrls = <String>[];
  int pauseCount = 0;
  int stopCount = 0;
  int disposeCount = 0;
  bool shouldFail = false;

  @override
  Future<void> playUrl(String url) async {
    if (shouldFail) {
      throw Exception('Audio load failed');
    }
    playedUrls.add(url);
  }

  @override
  Future<void> pause() async {
    pauseCount += 1;
  }

  @override
  Future<void> stop() async {
    stopCount += 1;
  }

  @override
  Future<void> dispose() async {
    disposeCount += 1;
  }
}

class FakeFeedbackSoundsService implements FeedbackSoundsService {
  int successCount = 0;
  int errorCount = 0;
  int levelCompleteCount = 0;

  @override
  Future<void> playSuccess() async {
    successCount += 1;
  }

  @override
  Future<void> playError() async {
    errorCount += 1;
  }

  @override
  Future<void> playLevelComplete() async {
    levelCompleteCount += 1;
  }

  @override
  Future<void> dispose() async {}
}

class FakeGamesRepository implements GamesRepository {
  List<GameCatalogResponseDtoItemsItem> catalogItems = <GameCatalogResponseDtoItemsItem>[];
  Object? catalogError;

  GameDetailResponseDto? gameDetail;
  Object? gameDetailError;

  String nextSessionId = 'session-1';
  Object? startSessionError;
  int startSessionCalls = 0;

  final List<RecordGameAttemptRequestDto> recordedAttempts = <RecordGameAttemptRequestDto>[];
  Future<void> Function(RecordGameAttemptRequestDto attempt)? onRecordAttempt;

  GameSessionSummaryDto? finishSummary;
  Object? finishError;
  final List<FinishGameSessionRequestDtoStatus> finishStatuses =
      <FinishGameSessionRequestDtoStatus>[];

  List<GameSessionHistoryResponseDtoItemsItem> historyItems =
      <GameSessionHistoryResponseDtoItemsItem>[];
  Object? historyError;

  @override
  Future<GameCatalogResponseDto> listCatalog() async {
    if (catalogError != null) {
      throw catalogError!;
    }
    return GameCatalogResponseDto(items: catalogItems);
  }

  @override
  Future<GameDetailResponseDto> getGameBySlug(String slug) async {
    if (gameDetailError != null) {
      throw gameDetailError!;
    }
    return gameDetail ?? buildSampleGameDetail(slug: slug);
  }

  @override
  Future<StartGameSessionResponseDto> startSession({
    required String gameId,
    required String levelId,
  }) async {
    startSessionCalls += 1;
    if (startSessionError != null) {
      throw startSessionError!;
    }
    return StartGameSessionResponseDto(
      sessionId: nextSessionId,
      gameId: gameId,
      levelId: levelId,
      patientId: 'patient-1',
      origin: StartGameSessionResponseDtoOrigin.casaRemoto,
      status: StartGameSessionResponseDtoStatus.inProgress,
      startedAt: DateTime.utc(2026, 12, 22, 12),
    );
  }

  @override
  Future<GameAttemptResponseDto> recordAttempt({
    required String sessionId,
    required RecordGameAttemptRequestDto attempt,
  }) async {
    if (onRecordAttempt != null) {
      await onRecordAttempt!(attempt);
    }
    recordedAttempts.add(attempt);
    return GameAttemptResponseDto(
      id: 'attempt-${recordedAttempts.length}',
      sessionId: sessionId,
      sequenceOrder: attempt.sequenceOrder,
      roundNumber: attempt.roundNumber,
      stimulusId: attempt.stimulusId,
      stimulusLabel: attempt.stimulusLabel,
      selectedOptionId: attempt.selectedOptionId,
      selectedOptionLabel: attempt.selectedOptionLabel,
      isCorrect: attempt.isCorrect,
      reactionTimeMs: attempt.reactionTimeMs,
      createdAt: DateTime.utc(2026, 12, 22, 12, 0, 1),
    );
  }

  @override
  Future<GameSessionSummaryDto> finishSession({
    required String sessionId,
    required FinishGameSessionRequestDtoStatus status,
  }) async {
    finishStatuses.add(status);
    if (finishError != null) {
      throw finishError!;
    }
    return finishSummary ?? buildSampleSummary(id: sessionId, status: status);
  }

  @override
  Future<GameSessionHistoryResponseDto> listHistory({int limit = 20}) async {
    if (historyError != null) {
      throw historyError!;
    }
    return GameSessionHistoryResponseDto(items: historyItems);
  }
}

GameCatalogResponseDtoItemsItem buildSampleCatalogItem({
  String id = 'game-1',
  String slug = 'associacao-som-imagem',
  String name = 'Associação Som-Imagem',
  String categoryLabel = 'Fonoaudiologia',
  int levelsCount = 3,
  GameCatalogResponseDtoItemsItemTheme theme =
      GameCatalogResponseDtoItemsItemTheme.emerald,
}) {
  return GameCatalogResponseDtoItemsItem(
    id: id,
    slug: slug,
    name: name,
    description: 'Ouça o som e escolha a figura correspondente.',
    categoryLabel: categoryLabel,
    theme: theme,
    coverImagePath: null,
    mechanicType: GameCatalogResponseDtoItemsItemMechanicType.associacao,
    runtimeType2: GameCatalogResponseDtoItemsItemRuntimeType.internal,
    levelsCount: levelsCount,
  );
}

GameDetailResponseDtoLevelsItemConfigObject buildSampleSoundImageConfig({
  int roundsCount = 2,
}) {
  final rounds = List.generate(roundsCount, (index) {
    final n = index + 1;
    return GameDetailResponseDtoLevelsItemConfigObjectRoundsItem(
      stimulusId: 'stim-$n',
      stimulusLabel: n == 1 ? 'Gato' : 'Pato',
      audioPath: 'audio/stim-$n.mp3',
      correctOptionId: 'opt-ok-$n',
      options: [
        GameDetailResponseDtoLevelsItemConfigObjectRoundsItemOptionsItem(
          optionId: 'opt-ok-$n',
          label: n == 1 ? 'Gato' : 'Pato',
          imagePath: 'images/ok-$n.png',
          imageAlt: n == 1 ? 'Figura de um gato' : 'Figura de um pato',
        ),
        GameDetailResponseDtoLevelsItemConfigObjectRoundsItemOptionsItem(
          optionId: 'opt-wrong-$n',
          label: n == 1 ? 'Bola' : 'Casa',
          imagePath: 'images/wrong-$n.png',
          imageAlt: n == 1 ? 'Figura de uma bola' : 'Figura de uma casa',
        ),
      ],
    );
  });

  return GameDetailResponseDtoLevelsItemConfigObject(
    mechanicType:
        GameDetailResponseDtoLevelsItemConfigObjectMechanicType.associacao,
    rounds: rounds,
  );
}

GameDetailResponseDto buildSampleGameDetail({
  String id = 'game-1',
  String slug = 'associacao-som-imagem',
  String name = 'Associação Som-Imagem',
  GameDetailResponseDtoRuntimeType runtimeType =
      GameDetailResponseDtoRuntimeType.internal,
  bool level2Unlocked = false,
}) {
  return GameDetailResponseDto(
    id: id,
    slug: slug,
    name: name,
    description: 'Ouça o som e escolha a figura correspondente.',
    categoryLabel: 'Fonoaudiologia',
    theme: GameDetailResponseDtoTheme.emerald,
    coverImagePath: null,
    mechanicType: GameDetailResponseDtoMechanicType.associacao,
    runtimeType2: runtimeType,
    levelsCount: 2,
    externalUrl: null,
    levels: [
      GameDetailResponseDtoLevelsItem(
        id: 'level-1',
        levelNumber: 1,
        title: 'Sons Iniciais',
        difficultyLabel: 'Fácil',
        config: buildSampleSoundImageConfig(roundsCount: 2),
        isUnlocked: true,
        isCompleted: level2Unlocked,
      ),
      GameDetailResponseDtoLevelsItem(
        id: 'level-2',
        levelNumber: 2,
        title: 'Pares Mínimos',
        difficultyLabel: 'Médio',
        config: buildSampleSoundImageConfig(roundsCount: 2),
        isUnlocked: level2Unlocked,
        isCompleted: false,
      ),
    ],
  );
}

GameSessionSummaryDto buildSampleSummary({
  String id = 'session-1',
  FinishGameSessionRequestDtoStatus status =
      FinishGameSessionRequestDtoStatus.completed,
}) {
  return GameSessionSummaryDto(
    id: id,
    gameId: 'game-1',
    gameName: 'Associação Som-Imagem',
    gameSlug: 'associacao-som-imagem',
    levelId: 'level-1',
    levelNumber: 1,
    levelTitle: 'Sons Iniciais',
    patientId: 'patient-1',
    patientName: 'Maria Clara',
    origin: GameSessionSummaryDtoOrigin.casaRemoto,
    status: status == FinishGameSessionRequestDtoStatus.completed
        ? GameSessionSummaryDtoStatus.completed
        : GameSessionSummaryDtoStatus.abandoned,
    startedAt: DateTime.utc(2026, 12, 22, 12, 0),
    endedAt: DateTime.utc(2026, 12, 22, 12, 1),
    correctCount: 2,
    errorCount: 1,
    totalAttempts: 3,
    durationSeconds: 60,
    accuracyPercentage: 67,
  );
}

GameSessionHistoryResponseDtoItemsItem buildSampleHistoryItem({
  String id = 'hist-1',
  GameSessionHistoryResponseDtoItemsItemStatus status =
      GameSessionHistoryResponseDtoItemsItemStatus.completed,
  num accuracyPercentage = 85,
  int durationSeconds = 45,
}) {
  return GameSessionHistoryResponseDtoItemsItem(
    id: id,
    gameId: 'game-1',
    gameName: 'Associação Som-Imagem',
    gameSlug: 'associacao-som-imagem',
    levelId: 'level-1',
    levelNumber: 1,
    levelTitle: 'Sons Iniciais',
    patientId: 'patient-1',
    patientName: 'Maria Clara',
    origin: GameSessionHistoryResponseDtoItemsItemOrigin.casaRemoto,
    status: status,
    startedAt: DateTime.utc(2026, 12, 22, 14, 30),
    endedAt: DateTime.utc(2026, 12, 22, 14, 31),
    correctCount: 3,
    errorCount: 1,
    totalAttempts: 4,
    durationSeconds: durationSeconds,
    accuracyPercentage: accuracyPercentage,
  );
}

DioException buildDioError(int statusCode, {String? message}) {
  final options = RequestOptions(path: '/games');
  return DioException(
    requestOptions: options,
    response: Response<Object?>(
      requestOptions: options,
      statusCode: statusCode,
      data: message != null ? <String, Object?>{'message': message} : null,
    ),
    type: DioExceptionType.badResponse,
  );
}
