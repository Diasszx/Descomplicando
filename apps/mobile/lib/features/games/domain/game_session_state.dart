import 'package:flutter/foundation.dart';
import '../../../core/api/generated/api.dart';

enum GameSessionPhase {
  idle,
  starting,
  playing,
  finishing,
  completed,
  error,
}

@immutable
class GameSessionUiState {
  const GameSessionUiState({
    this.phase = GameSessionPhase.idle,
    this.activeSessionId,
    this.selectedLevel,
    this.summary,
    this.pendingFinishStatus,
    this.pendingAttemptsCount = 0,
    this.errorMessage,
    this.isAccessRevoked = false,
  });

  final GameSessionPhase phase;
  final String? activeSessionId;
  final GameDetailResponseDtoLevelsItem? selectedLevel;
  final GameSessionSummaryDto? summary;
  final FinishGameSessionRequestDtoStatus? pendingFinishStatus;
  final int pendingAttemptsCount;
  final String? errorMessage;
  final bool isAccessRevoked;

  GameSessionUiState copyWith({
    GameSessionPhase? phase,
    String? activeSessionId,
    bool clearActiveSessionId = false,
    GameDetailResponseDtoLevelsItem? selectedLevel,
    GameSessionSummaryDto? summary,
    bool clearSummary = false,
    FinishGameSessionRequestDtoStatus? pendingFinishStatus,
    bool clearPendingFinishStatus = false,
    int? pendingAttemptsCount,
    String? errorMessage,
    bool clearErrorMessage = false,
    bool? isAccessRevoked,
  }) {
    return GameSessionUiState(
      phase: phase ?? this.phase,
      activeSessionId: clearActiveSessionId
          ? null
          : (activeSessionId ?? this.activeSessionId),
      selectedLevel: selectedLevel ?? this.selectedLevel,
      summary: clearSummary ? null : (summary ?? this.summary),
      pendingFinishStatus: clearPendingFinishStatus
          ? null
          : (pendingFinishStatus ?? this.pendingFinishStatus),
      pendingAttemptsCount: pendingAttemptsCount ?? this.pendingAttemptsCount,
      errorMessage: clearErrorMessage
          ? null
          : (errorMessage ?? this.errorMessage),
      isAccessRevoked: isAccessRevoked ?? this.isAccessRevoked,
    );
  }
}
