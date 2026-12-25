import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/core/api/api_providers.dart';
import 'package:fono_mobile/core/api/generated/api.dart';
import 'package:fono_mobile/features/auth/application/auth_controller.dart';
import 'package:fono_mobile/features/auth/data/auth_repository.dart';
import 'package:fono_mobile/features/auth/domain/auth_state.dart';
import 'auth_test_fakes.dart';

void main() {
  late InMemorySessionStorage storage;
  late FakeFirebaseAuthGateway firebaseGateway;
  late FakeAuthClient authClient;
  late DateTime fakeNow;

  ProviderContainer createContainer() {
    return ProviderContainer(
      overrides: [
        sessionStorageProvider.overrideWithValue(storage),
        firebaseAuthGatewayProvider.overrideWithValue(firebaseGateway),
        authClientProvider.overrideWithValue(authClient),
        authControllerProvider.overrideWith(
          () => AuthController(clock: () => fakeNow, autoBootstrap: false),
        ),
      ],
    );
  }

  setUp(() {
    storage = InMemorySessionStorage();
    firebaseGateway = FakeFirebaseAuthGateway();
    authClient = FakeAuthClient();
    fakeNow = DateTime.utc(2026, 12, 22, 10, 0);
  });

  group('US1 — Login, reabertura silenciosa, erro de rede e VERIFY_EMAIL', () {
    test('login válido de PACIENTE sincroniza, salva token no cofre e autentica', () async {
      authClient.syncResponse = buildSessionDto(
        role: AuthSessionResponseDtoUserRole.paciente,
      );
      final container = createContainer();
      addTearDown(container.dispose);

      final notifier = container.read(authControllerProvider.notifier);
      final error = await notifier.login(
        email: 'paciente@fono.app',
        password: 'Password123',
      );

      expect(error, isNull);
      expect(storage.token, 'fake-firebase-id-token');
      expect(container.read(authControllerProvider), isA<AuthAuthenticated>());
    });

    test('login válido de AUTONOMO autentica no shell', () async {
      authClient.syncResponse = buildSessionDto(
        role: AuthSessionResponseDtoUserRole.autonomo,
      );
      final container = createContainer();
      addTearDown(container.dispose);

      final error = await container.read(authControllerProvider.notifier).login(
            email: 'autonomo@fono.app',
            password: 'Password123',
          );

      expect(error, isNull);
      expect(container.read(authControllerProvider), isA<AuthAuthenticated>());
    });

    test('reabertura silenciosa revalida GET /auth/me e restaura sessão', () async {
      storage.token = 'persisted-token';
      storage.lastActivityUtc = fakeNow.subtract(const Duration(minutes: 5));
      authClient.meResponse = buildSessionDto();
      final container = createContainer();
      addTearDown(container.dispose);

      await container.read(authControllerProvider.notifier).bootstrap();

      expect(authClient.meCalls, 1);
      expect(container.read(authControllerProvider), isA<AuthAuthenticated>());
    });

    test('erro de rede no bootstrap entra em AuthNetworkError sem limpar cofre', () async {
      storage.token = 'persisted-token';
      storage.lastActivityUtc = fakeNow;
      authClient.meError = DioException(
        requestOptions: RequestOptions(path: '/auth/me'),
        type: DioExceptionType.connectionError,
      );
      final container = createContainer();
      addTearDown(container.dispose);

      await container.read(authControllerProvider.notifier).bootstrap();

      expect(container.read(authControllerProvider), isA<AuthNetworkError>());
      expect(storage.token, isNotNull);
      expect(storage.clearCount, 0);
    });

    test('sincronização inicial interrompida por rede permite retry idempotente (E1)', () async {
      authClient.syncError = DioException(
        requestOptions: RequestOptions(path: '/auth/sync'),
        type: DioExceptionType.connectionError,
      );
      final container = createContainer();
      addTearDown(container.dispose);

      final notifier = container.read(authControllerProvider.notifier);
      final firstError = await notifier.login(
        email: 'paciente@fono.app',
        password: 'Password123',
      );
      expect(firstError, isNotNull);
      expect(storage.token, 'fake-firebase-id-token');

      authClient.syncError = null;
      authClient.syncResponse = buildSessionDto();
      final retryError = await notifier.retryInitialSync();

      expect(retryError, isNull);
      expect(authClient.syncCalls, 2);
      expect(container.read(authControllerProvider), isA<AuthAuthenticated>());
    });

    test('bloqueia entrada no shell quando nextStep == VERIFY_EMAIL', () async {
      authClient.syncResponse = buildSessionDto(
        emailVerified: false,
        role: AuthSessionResponseDtoUserRole.autonomo,
        nextStep: AuthSessionResponseDtoNextStep.verifyEmail,
      );
      final container = createContainer();
      addTearDown(container.dispose);

      await container.read(authControllerProvider.notifier).login(
            email: 'autonomo@fono.app',
            password: 'Password123',
          );

      expect(
        container.read(authControllerProvider),
        isA<AuthRequiresEmailVerification>(),
      );
    });
  });

  group('US2 — Troca obrigatória de senha no primeiro acesso', () {
    test('bloqueia shell até troca de senha e confirma via POST /auth/password-changed', () async {
      authClient.syncResponse = buildSessionDto(
        mustChangePassword: true,
        nextStep: AuthSessionResponseDtoNextStep.changePassword,
      );
      authClient.meResponse = authClient.syncResponse;
      authClient.confirmPasswordChangedResponse = buildSessionDto(
        mustChangePassword: false,
        nextStep: AuthSessionResponseDtoNextStep.ready,
      );

      final container = createContainer();
      addTearDown(container.dispose);
      final notifier = container.read(authControllerProvider.notifier);

      await notifier.login(email: 'paciente@fono.app', password: 'TempPassword1');
      expect(
        container.read(authControllerProvider),
        isA<AuthRequiresPasswordChange>(),
      );

      // Reabrir o app antes de trocar mantém o bloqueio
      await notifier.bootstrap();
      expect(
        container.read(authControllerProvider),
        isA<AuthRequiresPasswordChange>(),
      );

      // Concluir troca de senha libera o shell
      final changeError = await notifier.completeForcePasswordChange(
        currentPassword: 'TempPassword1',
        newPassword: 'NewPersonalPassword1',
      );
      expect(changeError, isNull);
      expect(firebaseGateway.updatePasswordCalls, 1);
      expect(authClient.confirmPasswordChangedCalls, 1);
      expect(container.read(authControllerProvider), isA<AuthAuthenticated>());
    });
  });

  group('US1 (010) — Acesso PROFISSIONAL com MFA, bloqueio exclusivo de ADMIN e conta inativa', () {
    test('permite PROFISSIONAL e direciona para MFA_VERIFY quando pendente', () async {
      authClient.syncResponse = buildSessionDto(
        role: AuthSessionResponseDtoUserRole.profissional,
        nextStep: AuthSessionResponseDtoNextStep.mfaVerify,
      );
      final container = createContainer();
      addTearDown(container.dispose);

      await container.read(authControllerProvider.notifier).login(
            email: 'fono@clinica.com',
            password: 'Password123',
          );

      expect(container.read(authControllerProvider), isA<AuthRequiresMfaVerify>());
      expect(storage.token, isNotNull);
    });

    test('bloqueia ADMIN e limpa cofre imediatamente', () async {
      authClient.syncResponse = buildSessionDto(
        role: AuthSessionResponseDtoUserRole.admin,
      );
      final container = createContainer();
      addTearDown(container.dispose);

      await container.read(authControllerProvider.notifier).login(
            email: 'admin@fonogames.app',
            password: 'Password123',
          );

      expect(container.read(authControllerProvider), isA<AuthRoleBlocked>());
      expect(storage.token, isNull);
    });

    test('revoga sessão quando status != ACTIVE ou HTTP 401', () async {
      storage.token = 'persisted-token';
      storage.lastActivityUtc = fakeNow;
      authClient.meResponse = buildSessionDto(
        status: AuthSessionResponseDtoUserStatus.inactive,
      );
      final container = createContainer();
      addTearDown(container.dispose);

      await container.read(authControllerProvider.notifier).bootstrap();

      expect(container.read(authControllerProvider), isA<AuthUnauthenticated>());
      expect(storage.token, isNull);
      expect(firebaseGateway.signOutCalls, 1);
    });

    test('conduz para tela nativa MFA_VERIFY quando MFA opcional está pendente', () async {
      authClient.syncResponse = buildSessionDto(
        nextStep: AuthSessionResponseDtoNextStep.mfaVerify,
      );
      final container = createContainer();
      addTearDown(container.dispose);

      await container.read(authControllerProvider.notifier).login(
            email: 'paciente@fono.app',
            password: 'Password123',
          );

      expect(
        container.read(authControllerProvider),
        isA<AuthRequiresMfaVerify>(),
      );
      expect(storage.token, isNotNull);
    });
  });
}
