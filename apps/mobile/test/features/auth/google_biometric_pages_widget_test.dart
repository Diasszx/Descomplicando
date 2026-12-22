import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/core/api/api_providers.dart';
import 'package:fono_mobile/core/security/biometric_enrollment_storage.dart';
import 'package:fono_mobile/core/theme/app_theme.dart';
import 'package:fono_mobile/features/auth/application/auth_controller.dart';
import 'package:fono_mobile/features/auth/data/auth_repository.dart';
import 'package:fono_mobile/features/auth/data/biometric_auth_gateway.dart';
import 'package:fono_mobile/features/auth/presentation/pages/login_page.dart';
import 'package:fono_mobile/features/shell/presentation/tabs/profile_tab.dart';

import 'auth_test_fakes.dart';

void main() {
  group('LoginPage & ProfileTab — Google + Biometria', () {
    testWidgets('LoginPage exibe "Continuar com Google" e "Entrar com digital" quando há vínculo biométrico', (tester) async {
      final bioGateway = FakeBiometricAuthGateway()..available = true;
      final bioStorage = InMemoryBiometricEnrollmentStorage()
        ..enrollment = const BiometricEnrollmentRecord(
          credentialId: '770e8400-e29b-41d4-a716-446655440099',
          userId: '550e8400-e29b-41d4-a716-446655440001',
          email: 'adam@gmail.com',
          displayName: 'Adam Silva',
          privateKeyBase64: 'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
        );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            sessionStorageProvider.overrideWithValue(InMemorySessionStorage()),
            firebaseAuthGatewayProvider
                .overrideWithValue(FakeFirebaseAuthGateway()),
            authClientProvider.overrideWithValue(FakeAuthClient()),
            biometricAuthGatewayProvider.overrideWithValue(bioGateway),
            biometricEnrollmentStorageProvider.overrideWithValue(bioStorage),
            authControllerProvider.overrideWith(
              () => AuthController(autoBootstrap: false),
            ),
          ],
          child: MaterialApp(
            theme: FonoTheme.light(),
            home: const LoginPage(),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('login_biometric_button')), findsOneWidget);
      expect(find.text('Entrar com digital'), findsOneWidget);
      expect(find.text('adam@gmail.com'), findsOneWidget);
      expect(find.byKey(const Key('login_google_button')), findsOneWidget);
      expect(find.text('Continuar com Google'), findsOneWidget);
    });

    testWidgets('ProfileTab exibe switch de biometria em aparelho compatível', (tester) async {
      final bioGateway = FakeBiometricAuthGateway()..available = true;
      final bioStorage = InMemoryBiometricEnrollmentStorage();
      final user = buildSessionDto(name: 'Adam Silva', email: 'adam@gmail.com').user;

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            sessionStorageProvider.overrideWithValue(InMemorySessionStorage()),
            firebaseAuthGatewayProvider
                .overrideWithValue(FakeFirebaseAuthGateway()),
            authClientProvider.overrideWithValue(FakeAuthClient()),
            biometricAuthGatewayProvider.overrideWithValue(bioGateway),
            biometricEnrollmentStorageProvider.overrideWithValue(bioStorage),
            authControllerProvider.overrideWith(
              () => AuthController(autoBootstrap: false),
            ),
          ],
          child: MaterialApp(
            theme: FonoTheme.light(),
            home: Scaffold(body: ProfileTab(user: user)),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('profile_biometric_switch')), findsOneWidget);
      expect(find.text('Acesso rápido com digital'), findsOneWidget);
    });
  });
}
