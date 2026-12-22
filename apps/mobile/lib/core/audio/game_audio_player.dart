import 'package:audioplayers/audioplayers.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Abstração testável para reprodução de áudios de estímulo terapêutico (URL remota).
abstract interface class GameAudioPlayer {
  Future<void> playUrl(String url);
  Future<void> pause();
  Future<void> stop();
  Future<void> dispose();
}

class AudioPlayersGameAudioPlayer implements GameAudioPlayer {
  AudioPlayersGameAudioPlayer({AudioPlayer? player})
      : _player = player ?? AudioPlayer();

  final AudioPlayer _player;

  @override
  Future<void> playUrl(String url) async {
    await _player.stop();
    await _player.play(UrlSource(url));
  }

  @override
  Future<void> pause() async {
    await _player.pause();
  }

  @override
  Future<void> stop() async {
    await _player.stop();
  }

  @override
  Future<void> dispose() async {
    await _player.dispose();
  }
}

/// Factory injetável para criar instâncias de [GameAudioPlayer] por partida.
final gameAudioPlayerFactoryProvider = Provider<GameAudioPlayer Function()>((ref) {
  return () => AudioPlayersGameAudioPlayer();
});
