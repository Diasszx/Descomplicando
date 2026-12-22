import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/core/api/generated/api.dart';
import 'package:fono_mobile/core/audio/feedback_sounds_service.dart';
import 'package:fono_mobile/core/audio/game_audio_player.dart';
import 'package:fono_mobile/core/theme/app_theme.dart';
import 'package:fono_mobile/features/games/engines/sound_image/sound_image_game_widget.dart';

import '../games_test_fakes.dart';

void main() {
  group('SoundImageGameWidget (US2)', () {
    testWidgets('mantém mesma rodada no erro, avança no acerto e dispara onComplete ao final', (tester) async {
      final fakeAudio = FakeGameAudioPlayer();
      final fakeSfx = FakeFeedbackSoundsService();
      final attempts = <RecordGameAttemptRequestDto>[];
      var completed = false;

      final config = buildSampleSoundImageConfig(roundsCount: 1);

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            gameAudioPlayerFactoryProvider.overrideWithValue(() => fakeAudio),
            feedbackSoundsServiceProvider.overrideWithValue(fakeSfx),
          ],
          child: MaterialApp(
            theme: FonoTheme.light(),
            home: Scaffold(
              body: SoundImageGameWidget(
                config: config,
                resolveMediaUrl: (path) => 'https://cdn.example.com/$path',
                onAttempt: attempts.add,
                onComplete: () => completed = true,
                onAbortRequest: () {},
                isSfxMuted: false,
                random: Random(7),
                transitionDelay: const Duration(milliseconds: 50),
              ),
            ),
          ),
        ),
      );

      await tester.pumpAndSettle();

      // Reproduz o áudio automaticamente ao iniciar a rodada
      expect(fakeAudio.playedUrls.length, 1);

      // Botão "Repetir som" reproduz novamente
      await tester.tap(find.text('Repetir som'));
      await tester.pumpAndSettle();
      expect(fakeAudio.playedUrls.length, 2);

      // Toque na opção incorreta ("Bola") mantém na rodada 1
      await tester.ensureVisible(find.text('Bola'));
      await tester.tap(find.text('Bola'));
      await tester.pumpAndSettle();
      expect(attempts.length, 1);
      expect(attempts.first.isCorrect, isFalse);
      expect(attempts.first.sequenceOrder, 1);
      expect(fakeSfx.errorCount, 1);
      expect(completed, isFalse);
      expect(find.textContaining('Quase lá'), findsOneWidget);

      // Toque na opção correta ("Gato") registra acerto e finaliza após transição
      await tester.ensureVisible(find.text('Gato'));
      await tester.tap(find.text('Gato'));
      await tester.pump(const Duration(milliseconds: 10));
      // Toque extra durante transição deve ser ignorado
      await tester.tap(find.text('Gato'));
      await tester.pump(const Duration(milliseconds: 100));
      await tester.pumpAndSettle();

      expect(attempts.length, 2);
      expect(attempts.last.isCorrect, isTrue);
      expect(attempts.last.sequenceOrder, 2);
      expect(fakeSfx.levelCompleteCount, 1);
      expect(completed, isTrue);
    });

    testWidgets('exibe dica visual acessível quando o áudio falha ao carregar', (tester) async {
      final fakeAudio = FakeGameAudioPlayer()..shouldFail = true;
      final fakeSfx = FakeFeedbackSoundsService();

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            gameAudioPlayerFactoryProvider.overrideWithValue(() => fakeAudio),
            feedbackSoundsServiceProvider.overrideWithValue(fakeSfx),
          ],
          child: MaterialApp(
            theme: FonoTheme.light(),
            home: Scaffold(
              body: SoundImageGameWidget(
                config: buildSampleSoundImageConfig(roundsCount: 1),
                resolveMediaUrl: (path) => 'https://cdn.example.com/$path',
                onAttempt: (_) {},
                onComplete: () {},
                onAbortRequest: () {},
                isSfxMuted: true,
                random: Random(1),
              ),
            ),
          ),
        ),
      );

      await tester.pumpAndSettle();
      expect(find.textContaining('Áudio indisponível no momento'), findsOneWidget);
      expect(find.textContaining('Gato'), findsWidgets);
    });
  });
}
