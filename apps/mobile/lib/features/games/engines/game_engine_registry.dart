import 'package:flutter/widgets.dart';
import '../../../core/api/generated/api.dart';
import 'sound_image/sound_image_game_widget.dart';

typedef GameAttemptCallback = void Function(RecordGameAttemptRequestDto attempt);

/// Contrato extensível para qualquer engine mobile (Widgets nativos hoje ou Flame no futuro).
abstract interface class GameEngineDescriptor {
  bool supports(
    GameDetailResponseDto game,
    GameDetailResponseDtoLevelsItem level,
  );

  Widget build({
    required BuildContext context,
    required GameDetailResponseDto game,
    required GameDetailResponseDtoLevelsItem level,
    required String Function(String relativePath) resolveMediaUrl,
    required GameAttemptCallback onAttempt,
    required VoidCallback onComplete,
    required VoidCallback onAbortRequest,
    required bool isSfxMuted,
  });
}

class SoundImageEngineDescriptor implements GameEngineDescriptor {
  const SoundImageEngineDescriptor();

  @override
  bool supports(
    GameDetailResponseDto game,
    GameDetailResponseDtoLevelsItem level,
  ) {
    if (game.runtimeType2 != GameDetailResponseDtoRuntimeType.internal) {
      return false;
    }
    return level.config is GameDetailResponseDtoLevelsItemConfigObject;
  }

  @override
  Widget build({
    required BuildContext context,
    required GameDetailResponseDto game,
    required GameDetailResponseDtoLevelsItem level,
    required String Function(String relativePath) resolveMediaUrl,
    required GameAttemptCallback onAttempt,
    required VoidCallback onComplete,
    required VoidCallback onAbortRequest,
    required bool isSfxMuted,
  }) {
    final config = level.config as GameDetailResponseDtoLevelsItemConfigObject;
    return SoundImageGameWidget(
      config: config,
      resolveMediaUrl: resolveMediaUrl,
      onAttempt: onAttempt,
      onComplete: onComplete,
      onAbortRequest: onAbortRequest,
      isSfxMuted: isSfxMuted,
    );
  }
}

/// Registro central de engines suportadas no aplicativo mobile.
class GameEngineRegistry {
  const GameEngineRegistry([
    this._descriptors = const <GameEngineDescriptor>[
      SoundImageEngineDescriptor(),
    ],
  ]);

  final List<GameEngineDescriptor> _descriptors;

  GameEngineDescriptor? resolve(
    GameDetailResponseDto game,
    GameDetailResponseDtoLevelsItem level,
  ) {
    for (final descriptor in _descriptors) {
      if (descriptor.supports(game, level)) {
        return descriptor;
      }
    }
    return null;
  }

  bool supportsGame(GameDetailResponseDto game) {
    if (game.runtimeType2 != GameDetailResponseDtoRuntimeType.internal) {
      return false;
    }
    if (game.levels.isEmpty) {
      return false;
    }
    return game.levels.any((level) => resolve(game, level) != null);
  }
}
