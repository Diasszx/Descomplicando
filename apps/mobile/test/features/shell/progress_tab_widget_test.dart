import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/core/api/generated/api.dart';
import 'package:fono_mobile/core/theme/app_theme.dart';
import 'package:fono_mobile/features/games/data/games_repository.dart';
import 'package:fono_mobile/features/shell/presentation/tabs/progress_tab.dart';

import '../games/games_test_fakes.dart';

void main() {
  Widget buildSubject(FakeGamesRepository repo) {
    return ProviderScope(
      overrides: [
        gamesRepositoryProvider.overrideWithValue(repo),
      ],
      child: MaterialApp(
        theme: FonoTheme.light(),
        home: const Scaffold(body: ProgressTab()),
      ),
    );
  }

  group('ProgressTab (US4)', () {
    testWidgets('exibe estado vazio acolhedor quando não há sessões registradas', (tester) async {
      final repo = FakeGamesRepository()..historyItems = [];

      await tester.pumpWidget(buildSubject(repo));
      await tester.pumpAndSettle();

      expect(find.text('Nenhuma prática concluída ainda'), findsOneWidget);
    });

    testWidgets('exibe resumo de métricas e sessões concluídas/interrompidas', (tester) async {
      final repo = FakeGamesRepository()
        ..historyItems = [
          buildSampleHistoryItem(
            id: 'h1',
            status: GameSessionHistoryResponseDtoItemsItemStatus.completed,
            accuracyPercentage: 90,
          ),
          buildSampleHistoryItem(
            id: 'h2',
            status: GameSessionHistoryResponseDtoItemsItemStatus.abandoned,
            accuracyPercentage: 50,
          ),
        ];

      await tester.pumpWidget(buildSubject(repo));
      await tester.pumpAndSettle();

      expect(find.text('Concluídas'), findsOneWidget);
      expect(find.text('Média de acertos'), findsOneWidget);
      expect(find.text('90%'), findsOneWidget);
      expect(find.text('Concluída'), findsOneWidget);
      expect(find.text('Interrompida'), findsOneWidget);
    });

    testWidgets('exibe erro e permite tentar novamente', (tester) async {
      final repo = FakeGamesRepository()
        ..historyError = buildDioError(500, message: 'Erro de servidor');

      await tester.pumpWidget(buildSubject(repo));
      await tester.pumpAndSettle();

      expect(find.text('Não foi possível carregar seu histórico'), findsOneWidget);

      repo.historyError = null;
      repo.historyItems = [buildSampleHistoryItem()];

      await tester.tap(find.text('Tentar novamente'));
      await tester.pumpAndSettle();

      expect(find.text('Práticas recentes'), findsOneWidget);
    });
  });
}
