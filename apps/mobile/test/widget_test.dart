import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/core/api/api_providers.dart';
import 'package:fono_mobile/features/auth/data/auth_repository.dart';
import 'package:fono_mobile/main.dart';
import 'features/auth/auth_test_fakes.dart';

void main() {
  testWidgets('Redireciona para tela de login quando não há sessão salva', (WidgetTester tester) async {
    final storage = InMemorySessionStorage();
    final firebaseGateway = FakeFirebaseAuthGateway();
    final authClient = FakeAuthClient();

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          sessionStorageProvider.overrideWithValue(storage),
          firebaseAuthGatewayProvider.overrideWithValue(firebaseGateway),
          authClientProvider.overrideWithValue(authClient),
        ],
        child: const FonoGamesApp(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Entrar na FonoGames'), findsOneWidget);
  });
}
