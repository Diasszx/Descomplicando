import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/core/api/generated/api.dart';
import 'package:fono_mobile/core/theme/app_theme.dart';
import 'package:fono_mobile/features/games/data/games_repository.dart';
import 'package:fono_mobile/features/shell/presentation/tabs/games_tab.dart';

import '../auth/auth_test_fakes.dart';
import '../games/games_test_fakes.dart';

void main() {
  Widget buildSubject({
    required FakeGamesRepository repo,
    AuthSessionResponseDtoUserRole role =
        AuthSessionResponseDtoUserRole.paciente,
  }) {
    final user = buildSessionDto(name: 'Adam Silva', role: role).user;
    return ProviderScope(
      overrides: [
        gamesRepositoryProvider.overrideWithValue(repo),
      ],
      child: MaterialApp(
        theme: FonoTheme.light(),
        home: Scaffold(body: GamesTab(user: user)),
      ),
    );
  }

  group('GamesTab (US1)', () {
    testWidgets('exibe exclusivamente os jogos reais liberados e nenhum jogo fictício', (tester) async {
      final repo = FakeGamesRepository()
        ..catalogItems = [buildSampleCatalogItem()];

      await tester.pumpWidget(buildSubject(repo: repo));
      await tester.pumpAndSettle();

      expect(find.text('Jogos Liberados'), findsOneWidget);
      expect(find.text('Associação Som-Imagem'), findsOneWidget);
      expect(find.text('3 Níveis'), findsOneWidget);

      expect(find.text('A-E-I-O-U (Vogais)'), findsNothing);
      expect(find.text('Consciência Fonológica dos Animais'), findsNothing);
      expect(find.text('Raciocínio & Números Sonoros'), findsNothing);
    });

    testWidgets('exibe estado vazio específico quando paciente não tem jogos liberados', (tester) async {
      final repo = FakeGamesRepository()..catalogItems = [];

      await tester.pumpWidget(buildSubject(repo: repo));
      await tester.pumpAndSettle();

      expect(find.text('Nenhum jogo liberado no momento'), findsOneWidget);
      expect(find.text('Atualizar'), findsOneWidget);
    });

    testWidgets('exibe erro amigável e recarrega ao tocar em Tentar novamente', (tester) async {
      final repo = FakeGamesRepository()
        ..catalogError = buildDioError(500, message: 'Falha temporária');

      await tester.pumpWidget(buildSubject(repo: repo));
      await tester.pumpAndSettle();

      expect(find.text('Não foi possível carregar seus jogos'), findsOneWidget);

      repo.catalogError = null;
      repo.catalogItems = [buildSampleCatalogItem()];

      await tester.tap(find.text('Tentar novamente'));
      await tester.pumpAndSettle();

      expect(find.text('Associação Som-Imagem'), findsOneWidget);
    });
  });
}
