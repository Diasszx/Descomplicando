import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api/generated/api.dart';
import '../../../core/notifications/push_notification_service.dart';
import '../../../core/security/biometric_enrollment_storage.dart';
import '../data/auth_repository.dart';
import '../domain/auth_error_mapper.dart';
import '../domain/auth_state.dart';

@immutable
class BiometricStatusSnapshot {
  const BiometricStatusSnapshot({
    required this.isAvailable,
    required this.enrollment,
  });

  final bool isAvailable;
  final BiometricEnrollmentRecord? enrollment;

  bool isEnabledForUser(String userId) =>
      enrollment != null && enrollment!.userId == userId;
}

/// Estado reativo da disponibilidade e do vínculo biométrico no aparelho atual.
final biometricStatusProvider =
    FutureProvider.autoDispose<BiometricStatusSnapshot>((ref) async {
  final repository = ref.watch(authRepositoryProvider);
  final available = await repository.isBiometricAvailable();
  final enrollment = await repository.readBiometricEnrollment();
  return BiometricStatusSnapshot(
    isAvailable: available,
    enrollment: enrollment,
  );
});

/// Controller central da sessão mobile.
/// Garante que o PostgreSQL (`AuthSessionResponseDto`) seja a única fonte de verdade
/// para `role`, `status`, `mustChangePassword` e `nextStep`.
class AuthController extends Notifier<MobileAuthState> {
  static const Duration inactivityTimeout = Duration(minutes: 30);

  AuthController({
    DateTime Function()? clock,
    this._autoBootstrap = true,
  }) : _clock = clock ?? (() => DateTime.now().toUtc());

  final DateTime Function() _clock;
  final bool _autoBootstrap;
  bool _bootstrapped = false;

  AuthRepository get _repository => ref.read(authRepositoryProvider);

  @override
  MobileAuthState build() {
    if (_autoBootstrap && !_bootstrapped) {
      _bootstrapped = true;
      Future<void>.microtask(bootstrap);
    }
    return const AuthChecking();
  }

  /// Valida silenciosamente sessão persistida ao abrir o app.
  Future<void> bootstrap() async {
    state = const AuthChecking();
    try {
      final token = await _repository.readStoredToken();
      if (token == null || token.isEmpty) {
        state = const AuthUnauthenticated();
        return;
      }

      final lastActivity = await _repository.readLastActivityUtc();
      if (lastActivity != null &&
          _clock().difference(lastActivity) >= inactivityTimeout) {
        await _repository.logout(notifyBackend: false);
        state = const AuthUnauthenticated(
          noticeMessage: AuthErrorMapper.inactivityExpiredMessage,
        );
        return;
      }

      final session = await _repository.restoreSession();
      await _repository.touchActivity();
      await _applySession(session);
    } catch (error) {
      final failure = AuthErrorMapper.fromError(error);
      if (failure.isNetworkError) {
        state = AuthNetworkError(message: failure.message);
        return;
      }
      await _repository.logout(notifyBackend: false);
      state = AuthUnauthenticated(noticeMessage: failure.message);
    }
  }

  /// Executa login Firebase (e-mail/senha) + `POST /auth/sync`.
  Future<String?> login({
    required String email,
    required String password,
  }) async {
    try {
      final session = await _repository.signInAndSync(
        email: email,
        password: password,
      );
      await _applySession(session, evaluateBiometricPrompt: true);
      return null;
    } catch (error) {
      final failure = AuthErrorMapper.fromError(error);
      if (failure.shouldClearSession) {
        await _repository.logout(notifyBackend: false);
      }
      return failure.message;
    }
  }

  /// Executa login com Google (OpenID Connect) + `POST /auth/sync`.
  Future<String?> loginWithGoogle() async {
    try {
      final session = await _repository.signInWithGoogleAndSync();
      if (session == null) {
        // Cancelamento voluntário pelo usuário: retorna sem erro.
        return null;
      }
      await _applySession(session, evaluateBiometricPrompt: true);
      return null;
    } catch (error) {
      final failure = AuthErrorMapper.fromError(error);
      if (failure.shouldClearSession) {
        await _repository.logout(notifyBackend: false);
      }
      return failure.message;
    }
  }

  /// Executa reentrada rápida por digital (Challenge-Response ECDSA P-256 + Custom Token).
  Future<String?> loginWithBiometric() async {
    try {
      final session = await _repository.signInWithBiometric();
      if (session == null) {
        // Usuário cancelou o prompt de digital.
        return null;
      }
      await _applySession(session);
      return null;
    } catch (error) {
      ref.invalidate(biometricStatusProvider);
      final failure = AuthErrorMapper.fromError(error);
      return failure.message;
    }
  }

  /// Ativa o acesso rápido por digital para o usuário atualmente autenticado.
  Future<String?> enableBiometricLogin() async {
    final current = state;
    if (current is! AuthAuthenticated) {
      return 'Faça login novamente para configurar o acesso por digital.';
    }
    try {
      final enabled = await _repository.enableBiometricForUser(current.session.user);
      if (enabled) {
        state = AuthAuthenticated(
          session: current.session,
          pendingBiometricPrompt: false,
        );
        ref.invalidate(biometricStatusProvider);
        return null;
      }
      // Cancelou a confirmação biométrica durante o convite/switch
      if (current.pendingBiometricPrompt) {
        await dismissBiometricPrompt();
      }
      return 'Confirmação biométrica cancelada.';
    } catch (error) {
      return AuthErrorMapper.fromError(error).message;
    }
  }

  /// Registra a escolha "Agora não" para não insistir automaticamente nos próximos logins.
  Future<void> dismissBiometricPrompt() async {
    final current = state;
    if (current is! AuthAuthenticated) {
      return;
    }
    await _repository.dismissBiometricPrompt(current.session.user.id);
    state = AuthAuthenticated(
      session: current.session,
      pendingBiometricPrompt: false,
    );
  }

  /// Desativa o acesso rápido por digital (revoga no servidor e limpa cofre local).
  Future<String?> disableBiometricLogin() async {
    try {
      await _repository.disableBiometric();
      ref.invalidate(biometricStatusProvider);
      return null;
    } catch (error) {
      return AuthErrorMapper.fromError(error).message;
    }
  }

  /// Retoma sincronização inicial interrompida de forma idempotente.
  Future<String?> retryInitialSync() async {
    try {
      final session = await _repository.retrySyncOnly();
      await _applySession(session);
      return null;
    } catch (error) {
      final failure = AuthErrorMapper.fromError(error);
      if (failure.shouldClearSession) {
        await _repository.logout(notifyBackend: false);
        state = AuthUnauthenticated(noticeMessage: failure.message);
      }
      return failure.message;
    }
  }

  /// Conclui a troca obrigatória de senha no primeiro acesso (`US2`).
  Future<String?> completeForcePasswordChange({
    required String currentPassword,
    required String newPassword,
  }) async {
    try {
      final session = await _repository.changePasswordAndConfirm(
        currentPassword: currentPassword,
        newPassword: newPassword,
      );
      await _applySession(session, evaluateBiometricPrompt: true);
      return null;
    } catch (error) {
      final failure = AuthErrorMapper.fromError(error);
      if (failure.shouldClearSession) {
        await _repository.logout(notifyBackend: false);
        state = AuthUnauthenticated(noticeMessage: failure.message);
      }
      return failure.message;
    }
  }

  Future<String?> resendEmailVerification() async {
    try {
      await _repository.resendEmailVerification();
      return null;
    } catch (error) {
      return AuthErrorMapper.fromError(error).message;
    }
  }

  Future<String?> checkEmailVerificationNow() async {
    try {
      final session = await _repository.reloadAndCheckSession();
      await _applySession(session);
      if (state is AuthRequiresEmailVerification) {
        return 'Ainda não detectamos a confirmação do seu e-mail. Verifique sua caixa de entrada ou spam.';
      }
      return null;
    } catch (error) {
      final failure = AuthErrorMapper.fromError(error);
      if (failure.shouldClearSession) {
        await _repository.logout(notifyBackend: false);
        state = AuthUnauthenticated(noticeMessage: failure.message);
      }
      return failure.message;
    }
  }

  Future<MfaSetupResponseDto> startMfaSetup() {
    return _repository.setupMfa();
  }

  Future<String?> verifyMfaCode(String code) async {
    try {
      final session = await _repository.verifyMfaCode(code);
      await _applySession(session, evaluateBiometricPrompt: true);
      return null;
    } catch (error) {
      final failure = AuthErrorMapper.fromError(error);
      if (failure.shouldClearSession) {
        await _repository.logout(notifyBackend: false);
        state = AuthUnauthenticated(noticeMessage: failure.message);
      }
      return failure.message;
    }
  }

  Future<String?> sendPasswordReset({required String email}) async {
    try {
      await _repository.sendPasswordReset(email: email);
      return null;
    } catch (error) {
      return AuthErrorMapper.fromError(error).message;
    }
  }

  Future<void> logout({String? noticeMessage, bool notifyBackend = true}) async {
    if (notifyBackend) {
      await ref.read(pushNotificationServiceProvider).unregisterCurrentDevice();
    }
    await _repository.logout(notifyBackend: notifyBackend);
    ref.invalidate(biometricStatusProvider);
    state = AuthUnauthenticated(noticeMessage: noticeMessage);
  }

  Future<void> handleInactivityTimeout() async {
    if (!state.hasActiveSession) {
      return;
    }
    await logout(
      noticeMessage: AuthErrorMapper.inactivityExpiredMessage,
      notifyBackend: false,
    );
  }

  void returnToLogin() {
    state = const AuthUnauthenticated();
  }

  Future<void> _applySession(
    AuthSessionResponseDto session, {
    bool evaluateBiometricPrompt = false,
  }) async {
    final user = session.user;

    // 1. Conta inativa -> revoga imediatamente
    if (user.status != AuthSessionResponseDtoUserStatus.active) {
      await _repository.logout(notifyBackend: false);
      state = const AuthUnauthenticated(
        noticeMessage: AuthErrorMapper.accountInactiveMessage,
      );
      return;
    }

    // 2. Restrição estrita de perfis permitidos no mobile (ADMIN permanece bloqueado)
    final isAllowedRole =
        user.role == AuthSessionResponseDtoUserRole.paciente ||
        user.role == AuthSessionResponseDtoUserRole.autonomo ||
        user.role == AuthSessionResponseDtoUserRole.profissional;
    if (!isAllowedRole) {
      await _repository.logout(notifyBackend: false);
      state = AuthRoleBlocked(
        role: user.role,
        message: AuthErrorMapper.roleBlockedMessage,
      );
      return;
    }

    // 3. Verificação de e-mail pendente (FR-005)
    if (session.nextStep == AuthSessionResponseDtoNextStep.verifyEmail) {
      state = AuthRequiresEmailVerification(session: session);
      return;
    }

    // 4. Troca obrigatória de senha no primeiro acesso (US2 / FR-004)
    if (user.mustChangePassword ||
        session.nextStep == AuthSessionResponseDtoNextStep.changePassword) {
      state = AuthRequiresPasswordChange(session: session);
      return;
    }

    // 5. Fluxo MFA TOTP nativo (obrigatório para PROFISSIONAL e opcional para demais perfis)
    if (session.nextStep == AuthSessionResponseDtoNextStep.mfaSetup) {
      state = AuthRequiresMfaSetup(session: session);
      return;
    }
    if (session.nextStep == AuthSessionResponseDtoNextStep.mfaVerify) {
      state = AuthRequiresMfaVerify(session: session);
      return;
    }

    // 6. Isolamento em dispositivo compartilhado (FR-009): limpa credencial de outro usuário
    await _repository.clearBiometricIfDifferentUser(user.id);
    ref.invalidate(biometricStatusProvider);

    final shouldPrompt = evaluateBiometricPrompt
        ? await _repository.shouldPromptBiometricForUser(user.id)
        : false;

    // 7. Sessão pronta para o shell inicial
    state = AuthAuthenticated(
      session: session,
      pendingBiometricPrompt: shouldPrompt,
    );
  }
}

final authControllerProvider =
    NotifierProvider<AuthController, MobileAuthState>(AuthController.new);
