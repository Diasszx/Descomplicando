import '../../../core/api/generated/api.dart';

/// Máquina de estados tipada da autenticação mobile.
/// Consome exclusivamente os DTOs e enums gerados a partir do OpenAPI.
sealed class MobileAuthState {
  const MobileAuthState();

  /// Indica se existe uma sessão autenticada no dispositivo sujeita a timeout de 30m.
  bool get hasActiveSession => switch (this) {
        AuthAuthenticated() ||
        AuthRequiresPasswordChange() ||
        AuthRequiresEmailVerification() ||
        AuthRequiresMfaSetup() ||
        AuthRequiresMfaVerify() =>
          true,
        _ => false,
      };
}

final class AuthChecking extends MobileAuthState {
  const AuthChecking();
}

final class AuthNetworkError extends MobileAuthState {
  const AuthNetworkError({
    required this.message,
  });

  final String message;
}

final class AuthUnauthenticated extends MobileAuthState {
  const AuthUnauthenticated({
    this.noticeMessage,
  });

  final String? noticeMessage;
}

final class AuthRoleBlocked extends MobileAuthState {
  const AuthRoleBlocked({
    required this.role,
    required this.message,
  });

  final AuthSessionResponseDtoUserRole role;
  final String message;
}

final class AuthRequiresEmailVerification extends MobileAuthState {
  const AuthRequiresEmailVerification({
    required this.session,
  });

  final AuthSessionResponseDto session;
}

final class AuthRequiresPasswordChange extends MobileAuthState {
  const AuthRequiresPasswordChange({
    required this.session,
  });

  final AuthSessionResponseDto session;
}

final class AuthRequiresMfaSetup extends MobileAuthState {
  const AuthRequiresMfaSetup({
    required this.session,
  });

  final AuthSessionResponseDto session;
}

final class AuthRequiresMfaVerify extends MobileAuthState {
  const AuthRequiresMfaVerify({
    required this.session,
  });

  final AuthSessionResponseDto session;
}

final class AuthAuthenticated extends MobileAuthState {
  const AuthAuthenticated({
    required this.session,
    this.pendingBiometricPrompt = false,
  });

  final AuthSessionResponseDto session;
  final bool pendingBiometricPrompt;
}
