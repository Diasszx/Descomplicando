import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/core/api/api_providers.dart';
import 'package:fono_mobile/core/security/biometric_enrollment_storage.dart';
import 'package:fono_mobile/features/auth/data/auth_repository.dart';
import 'package:fono_mobile/features/auth/data/biometric_auth_gateway.dart';
import 'package:fono_mobile/features/games/data/games_repository.dart';
import 'package:fono_mobile/main.dart';
import '../auth/auth_test_fakes.dart';
import '../games/games_test_fakes.dart';

void main() {
  testWidgets('US4: exibe saudação, 3 abas (Jogos, Progresso, Perfil) e realiza logout seguro', (tester) async {
    final storage = InMemorySessionStorage()
      ..token = 'valid-token'
      ..lastActivityUtc = DateTime.now().toUtc();
    final firebaseGateway = FakeFirebaseAuthGateway();
    final authClient = FakeAuthClient()
      ..meResponse = buildSessionDto(name: 'Maria Clara');
    final gamesRepo = FakeGamesRepository();

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          sessionStorageProvider.overrideWithValue(storage),
          firebaseAuthGatewayProvider.overrideWithValue(firebaseGateway),
          authClientProvider.overrideWithValue(authClient),
          gamesRepositoryProvider.overrideWithValue(gamesRepo),
          biometricAuthGatewayProvider
              .overrideWithValue(FakeBiometricAuthGateway()..available = false),
          biometricEnrollmentStorageProvider
              .overrideWithValue(InMemoryBiometricEnrollmentStorage()),
        ],
        child: const FonoGamesApp(),
      ),
    );
    await tester.pumpAndSettle();

    // Aba Jogos (padrão)
    expect(find.text('Olá, Maria!'), findsOneWidget);
    expect(find.text('Jogos'), findsOneWidget);
    expect(find.text('Progresso'), findsOneWidget);
    expect(find.text('Perfil'), findsOneWidget);
    expect(find.textContaining('anúncio'), findsNothing);

    // Navegar para Progresso
    await tester.tap(find.text('Progresso'));
    await tester.pumpAndSettle();
    expect(find.text('Seu progresso'), findsOneWidget);

    // Navegar para Perfil e acionar Sair
    await tester.tap(find.text('Perfil'));
    await tester.pumpAndSettle();
    expect(find.text('Maria Clara'), findsOneWidget);

    await tester.tap(find.byKey(const Key('profile_logout_button')));
    await tester.pumpAndSettle();

    expect(storage.token, isNull);
    expect(find.text('Entrar na FonoGames'), findsOneWidget);
  });
}
