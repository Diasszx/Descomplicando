import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/core/api/generated/api.dart';
import 'package:fono_mobile/core/theme/app_theme.dart';
import 'package:fono_mobile/features/games/data/games_repository.dart';
import 'package:fono_mobile/features/games/presentation/pages/game_detail_page.dart';

import '../games_test_fakes.dart';

void main() {
  Widget buildSubject(FakeGamesRepository repo) {
    return ProviderScope(
      overrides: [
        gamesRepositoryProvider.overrideWithValue(repo),
      ],
      child: MaterialApp(
        theme: FonoTheme.light(),
        home: const GameDetailPage(slug: 'associacao-som-imagem'),
      ),
    );
  }

  group('GameDetailPage (US2)', () {
    testWidgets('exibe níveis com bloqueio sequencial (nível 1 aberto, nível 2 bloqueado)', (tester) async {
      final repo = FakeGamesRepository()
        ..gameDetail = buildSampleGameDetail(level2Unlocked: false);

      await tester.pumpWidget(buildSubject(repo));
      await tester.pumpAndSettle();

      expect(find.text('Sons Iniciais'), findsOneWidget);
      expect(find.text('Pares Mínimos'), findsOneWidget);
      expect(find.text('Conclua o nível anterior para desbloquear'), findsOneWidget);
    });

    testWidgets('exibe aviso "Disponível em breve" para jogos externos/não suportados', (tester) async {
      final repo = FakeGamesRepository()
        ..gameDetail = buildSampleGameDetail(
          runtimeType: GameDetailResponseDtoRuntimeType.externalIframe,
        );

      await tester.pumpWidget(buildSubject(repo));
      await tester.pumpAndSettle();

      expect(find.text('Disponível em breve no aplicativo'), findsOneWidget);
    });

    testWidgets('exibe mensagem de acesso não liberado quando API retorna 403', (tester) async {
      final repo = FakeGamesRepository()
        ..gameDetailError = buildDioError(
          403,
          message: 'Este jogo não está liberado no seu plano terapêutico ativo.',
        );

      await tester.pumpWidget(buildSubject(repo));
      await tester.pumpAndSettle();

      expect(find.text('Acesso não liberado'), findsOneWidget);
      expect(
        find.text('Este jogo não está liberado no seu plano terapêutico ativo.'),
        findsOneWidget,
      );
    });
  });
}
