import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:fono_mobile/core/api/generated/api.dart';
import 'package:fono_mobile/core/audio/feedback_sounds_service.dart';
import 'package:fono_mobile/core/audio/game_audio_player.dart';
import 'package:fono_mobile/core/theme/app_theme.dart';
import 'package:fono_mobile/features/games/data/games_repository.dart';
import 'package:fono_mobile/features/games/presentation/pages/game_detail_page.dart';
import 'package:fono_mobile/features/games/presentation/pages/game_play_page.dart';

import '../games_test_fakes.dart';

void main() {
  group('GamePlayPage (US3)', () {
    testWidgets('abre diálogo de confirmação ao tocar em Sair e encerra como abandoned ao confirmar', (tester) async {
      final repo = FakeGamesRepository();
      final game = buildSampleGameDetail();
      final level = game.levels.first;
      final fakeAudio = FakeGameAudioPlayer();
      final fakeSfx = FakeFeedbackSoundsService();

      final router = GoRouter(
        initialLocation: '/games/${game.slug}/play',
        routes: [
          GoRoute(
            path: '/shell',
            builder: (_, _) => const Scaffold(body: Text('Shell')),
          ),
          GoRoute(
            path: '/games/:slug/play',
            builder: (_, _) => GamePlayPage(
              slug: game.slug,
              levelId: level.id,
              routeArgs: GamePlayRouteArgs(game: game, level: level),
            ),
          ),
        ],
      );
      addTearDown(router.dispose);

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            gamesRepositoryProvider.overrideWithValue(repo),
            gameAudioPlayerFactoryProvider.overrideWithValue(() => fakeAudio),
            feedbackSoundsServiceProvider.overrideWithValue(fakeSfx),
          ],
          child: MaterialApp.router(
            theme: FonoTheme.light(),
            routerConfig: router,
          ),
        ),
      );

      await tester.pumpAndSettle();

      // Aciona botão Sair na partida
      await tester.tap(find.text('Sair'));
      await tester.pumpAndSettle();

      expect(find.text('Sair da partida?'), findsOneWidget);

      // Cancelar mantém a partida aberta
      await tester.tap(find.text('Continuar jogando'));
      await tester.pumpAndSettle();
      expect(repo.finishStatuses, isEmpty);

      // Confirmar encerra sessão como abandoned e volta para /shell
      await tester.tap(find.text('Sair'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Sair e salvar'));
      await tester.pumpAndSettle();

      expect(
        repo.finishStatuses,
        <FinishGameSessionRequestDtoStatus>[
          FinishGameSessionRequestDtoStatus.abandoned,
        ],
      );
      expect(find.text('Shell'), findsOneWidget);
    });
  });
}
