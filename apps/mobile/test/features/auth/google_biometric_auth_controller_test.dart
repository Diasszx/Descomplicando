import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/core/api/api_providers.dart';
import 'package:fono_mobile/core/api/generated/api.dart';
import 'package:fono_mobile/core/security/biometric_enrollment_storage.dart';
import 'package:fono_mobile/features/auth/application/auth_controller.dart';
import 'package:fono_mobile/features/auth/data/auth_repository.dart';
import 'package:fono_mobile/features/auth/data/biometric_auth_gateway.dart';
import 'package:fono_mobile/features/auth/domain/auth_state.dart';

import 'auth_test_fakes.dart';

void main() {
  ProviderContainer createContainer({
    required InMemorySessionStorage storage,
    required FakeFirebaseAuthGateway firebaseGateway,
    required FakeAuthClient authClient,
    required FakeBiometricAuthGateway biometricGateway,
    required InMemoryBiometricEnrollmentStorage biometricStorage,
  }) {
    return ProviderContainer(
      overrides: [
        sessionStorageProvider.overrideWithValue(storage),
        firebaseAuthGatewayProvider.overrideWithValue(firebaseGateway),
        authClientProvider.overrideWithValue(authClient),
        biometricAuthGatewayProvider.overrideWithValue(biometricGateway),
        biometricEnrollmentStorageProvider.overrideWithValue(biometricStorage),
        authControllerProvider.overrideWith(
          () => AuthController(autoBootstrap: false),
        ),
      ],
    );
  }

  group('Google Sign-In + Biometria (US1–US4)', () {
    test('US1 & US2: login com Google autentica e marca pendingBiometricPrompt em aparelho compatível', () async {
      final storage = InMemorySessionStorage();
      final firebase = FakeFirebaseAuthGateway();
      final authClient = FakeAuthClient()
        ..syncResponse = buildSessionDto(
          name: 'Ana Souza',
          email: 'ana@gmail.com',
          role: AuthSessionResponseDtoUserRole.autonomo,
        );
      final bioGateway = FakeBiometricAuthGateway()..available = true;
      final bioStorage = InMemoryBiometricEnrollmentStorage();

      final container = createContainer(
        storage: storage,
        firebaseGateway: firebase,
        authClient: authClient,
        biometricGateway: bioGateway,
        biometricStorage: bioStorage,
      );
      addTearDown(container.dispose);

      final error = await container
          .read(authControllerProvider.notifier)
          .loginWithGoogle();

      expect(error, isNull);
      final state = container.read(authControllerProvider);
      expect(state, isA<AuthAuthenticated>());
      expect((state as AuthAuthenticated).pendingBiometricPrompt, isTrue);

      // Aceita o convite e registra chave pública no servidor
      final enableError = await container
          .read(authControllerProvider.notifier)
          .enableBiometricLogin();
      expect(enableError, isNull);
      expect(authClient.registerBiometricCalls, 1);
      expect(bioStorage.enrollment, isNotNull);
      expect(bioStorage.enrollment!.email, 'ana@gmail.com');
    });

    test('US1: cancelamento do Google retorna sem erro e não altera estado', () async {
      final storage = InMemorySessionStorage();
      final firebase = FakeFirebaseAuthGateway()..googleTokenToReturn = null;
      final authClient = FakeAuthClient();
      final bioGateway = FakeBiometricAuthGateway();
      final bioStorage = InMemoryBiometricEnrollmentStorage();

      final container = createContainer(
        storage: storage,
        firebaseGateway: firebase,
        authClient: authClient,
        biometricGateway: bioGateway,
        biometricStorage: bioStorage,
      );
      addTearDown(container.dispose);

      final error = await container
          .read(authControllerProvider.notifier)
          .loginWithGoogle();

      expect(error, isNull);
      expect(authClient.syncCalls, 0);
    });

    test('US3: reentrada por digital executa challenge -> sign -> verify -> customToken e limpa se 401', () async {
      final storage = InMemorySessionStorage();
      final firebase = FakeFirebaseAuthGateway();
      final session = buildSessionDto(email: 'paciente@gmail.com');
      final authClient = FakeAuthClient()..meResponse = session;
      final bioGateway = FakeBiometricAuthGateway();
      final bioStorage = InMemoryBiometricEnrollmentStorage()
        ..enrollment = const BiometricEnrollmentRecord(
          credentialId: '770e8400-e29b-41d4-a716-446655440099',
          userId: '550e8400-e29b-41d4-a716-446655440001',
          email: 'paciente@gmail.com',
          displayName: 'Lucas Silva',
          privateKeyBase64: 'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
        );

      final container = createContainer(
        storage: storage,
        firebaseGateway: firebase,
        authClient: authClient,
        biometricGateway: bioGateway,
        biometricStorage: bioStorage,
      );
      addTearDown(container.dispose);

      final error = await container
          .read(authControllerProvider.notifier)
          .loginWithBiometric();

      expect(error, isNull);
      expect(authClient.challengeBiometricCalls, 1);
      expect(bioGateway.signCalls, 1);
      expect(authClient.verifyBiometricCalls, 1);
      expect(firebase.customTokenSignInCalls, 1);
      expect(container.read(authControllerProvider), isA<AuthAuthenticated>());

      // Simula revogação no servidor (401) -> deve limpar enrollment local
      await container.read(authControllerProvider.notifier).logout();
      authClient.verifyBiometricError = DioException(
        requestOptions: RequestOptions(path: '/auth/biometric/verify'),
        response: Response<Object?>(
          requestOptions: RequestOptions(path: '/auth/biometric/verify'),
          statusCode: 401,
        ),
        type: DioExceptionType.badResponse,
      );

      final revokedError = await container
          .read(authControllerProvider.notifier)
          .loginWithBiometric();
      expect(revokedError, isNotNull);
      expect(bioStorage.enrollment, isNull);
    });

    test('US4: desativar biometria revoga no servidor e limpa cofre local', () async {
      final storage = InMemorySessionStorage();
      final firebase = FakeFirebaseAuthGateway();
      final authClient = FakeAuthClient();
      final bioGateway = FakeBiometricAuthGateway();
      final bioStorage = InMemoryBiometricEnrollmentStorage()
        ..enrollment = const BiometricEnrollmentRecord(
          credentialId: '770e8400-e29b-41d4-a716-446655440099',
          userId: '550e8400-e29b-41d4-a716-446655440001',
          email: 'paciente@gmail.com',
          displayName: 'Lucas Silva',
          privateKeyBase64: 'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
        );

      final container = createContainer(
        storage: storage,
        firebaseGateway: firebase,
        authClient: authClient,
        biometricGateway: bioGateway,
        biometricStorage: bioStorage,
      );
      addTearDown(container.dispose);

      final error = await container
          .read(authControllerProvider.notifier)
          .disableBiometricLogin();

      expect(error, isNull);
      expect(authClient.revokeBiometricCalls, 1);
      expect(bioStorage.enrollment, isNull);
    });
  });
}
