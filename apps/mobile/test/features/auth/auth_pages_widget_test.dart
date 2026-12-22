import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/core/api/api_providers.dart';
import 'package:fono_mobile/core/api/generated/api.dart';
import 'package:fono_mobile/features/auth/data/auth_repository.dart';
import 'package:fono_mobile/main.dart';
import 'auth_test_fakes.dart';

void main() {
  late InMemorySessionStorage storage;
  late FakeFirebaseAuthGateway firebaseGateway;
  late FakeAuthClient authClient;

  Widget buildTestApp() {
    return ProviderScope(
      overrides: [
        sessionStorageProvider.overrideWithValue(storage),
        firebaseAuthGatewayProvider.overrideWithValue(firebaseGateway),
        authClientProvider.overrideWithValue(authClient),
      ],
      child: const FonoGamesApp(),
    );
  }

  setUp(() {
    storage = InMemorySessionStorage();
    firebaseGateway = FakeFirebaseAuthGateway();
    authClient = FakeAuthClient();
  });

  testWidgets('US1: valida campos vazios/inválidos antes de enviar requisição', (tester) async {
    await tester.pumpWidget(buildTestApp());
    await tester.pumpAndSettle();

    expect(find.text('Entrar na FonoGames'), findsOneWidget);

    await tester.tap(find.byKey(const Key('login_submit_button')));
    await tester.pumpAndSettle();

    expect(find.text('Informe um endereço de e-mail válido.'), findsOneWidget);
    expect(find.text('Informe sua senha.'), findsOneWidget);
    expect(firebaseGateway.signInCalls, 0);
  });

  testWidgets('US2: redireciona PACIENTE com mustChangePassword para troca obrigatória', (tester) async {
    authClient.syncResponse = buildSessionDto(
      mustChangePassword: true,
      nextStep: AuthSessionResponseDtoNextStep.changePassword,
    );

    await tester.pumpWidget(buildTestApp());
    await tester.pumpAndSettle();

    await tester.enterText(
      find.byKey(const Key('login_email_field')),
      'paciente@fono.app',
    );
    await tester.enterText(
      find.byKey(const Key('login_password_field')),
      'Temp1234',
    );
    await tester.tap(find.byKey(const Key('login_submit_button')));
    await tester.pumpAndSettle();

    expect(find.text('Crie sua nova senha pessoal'), findsOneWidget);
    expect(find.text('Salvar nova senha'), findsOneWidget);
  });

  testWidgets('US3: bloqueia PROFISSIONAL e orienta acesso pelo portal web', (tester) async {
    authClient.syncResponse = buildSessionDto(
      role: AuthSessionResponseDtoUserRole.profissional,
    );

    await tester.pumpWidget(buildTestApp());
    await tester.pumpAndSettle();

    await tester.enterText(
      find.byKey(const Key('login_email_field')),
      'fono@clinica.com',
    );
    await tester.enterText(
      find.byKey(const Key('login_password_field')),
      'Password123',
    );
    await tester.tap(find.byKey(const Key('login_submit_button')));
    await tester.pumpAndSettle();

    expect(find.text('Acesso pelo portal web'), findsOneWidget);
    expect(find.byKey(const Key('role_blocked_back_button')), findsOneWidget);
    expect(storage.token, isNull);
  });
}
