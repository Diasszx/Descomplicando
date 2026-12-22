import 'package:audioplayers/audioplayers.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Serviço de efeitos sonoros curtos de feedback (acerto, erro e conclusão de nível).
/// O mute deste serviço é independente do áudio do estímulo fonoaudiológico.
abstract interface class FeedbackSoundsService {
  Future<void> playSuccess();
  Future<void> playError();
  Future<void> playLevelComplete();
  Future<void> dispose();
}

class AudioPlayersFeedbackSoundsService implements FeedbackSoundsService {
  AudioPlayersFeedbackSoundsService({AudioPlayer? player})
      : _player = player ?? AudioPlayer();

  final AudioPlayer _player;

  @override
  Future<void> playSuccess() => _playAsset('sounds/success.wav');

  @override
  Future<void> playError() => _playAsset('sounds/error.wav');

  @override
  Future<void> playLevelComplete() => _playAsset('sounds/level-complete.wav');

  Future<void> _playAsset(String assetPath) async {
    try {
      await _player.stop();
      await _player.play(AssetSource(assetPath));
    } catch (_) {
      // Falha em SFX nunca deve interromper a partida terapêutica.
    }
  }

  @override
  Future<void> dispose() async {
    await _player.dispose();
  }
}

final feedbackSoundsServiceProvider = Provider<FeedbackSoundsService>((ref) {
  final service = AudioPlayersFeedbackSoundsService();
  ref.onDispose(() {
    service.dispose();
  });
  return service;
});
