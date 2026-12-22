import 'package:dio/dio.dart';
import 'package:fono_mobile/core/api/generated/api.dart';
import 'package:fono_mobile/core/security/secure_session_storage.dart';
import 'package:fono_mobile/features/auth/data/firebase_auth_gateway.dart';

class InMemorySessionStorage implements SessionStorage {
  String? token;
  DateTime? lastActivityUtc;
  int clearCount = 0;

  @override
  Future<void> saveToken(String value) async {
    token = value;
  }

  @override
  Future<String?> readToken() async => token;

  @override
  Future<void> touchActivity(DateTime utcNow) async {
    lastActivityUtc = utcNow.toUtc();
  }

  @override
  Future<DateTime?> readLastActivityUtc() async => lastActivityUtc;

  @override
  Future<void> clear() async {
    clearCount++;
    token = null;
    lastActivityUtc = null;
  }
}

class FakeFirebaseAuthGateway implements FirebaseAuthGateway {
  String tokenToReturn = 'fake-firebase-id-token';
  Object? signInError;
  Object? updatePasswordError;
  Object? resetError;
  Object? verifyEmailError;

  int signInCalls = 0;
  int updatePasswordCalls = 0;
  int sendPasswordResetCalls = 0;
  int sendEmailVerificationCalls = 0;
  int reloadCalls = 0;
  int signOutCalls = 0;
  String? lastResetEmail;

  @override
  Future<String> signInWithEmailAndPassword({
    required String email,
    required String password,
  }) async {
    signInCalls++;
    if (signInError != null) {
      throw signInError!;
    }
    return tokenToReturn;
  }

  @override
  Future<String?> getCurrentIdToken({bool forceRefresh = false}) async {
    return tokenToReturn;
  }

  @override
  Future<void> updatePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    updatePasswordCalls++;
    if (updatePasswordError != null) {
      throw updatePasswordError!;
    }
    tokenToReturn = 'refreshed-token-after-password-change';
  }

  @override
  Future<void> sendPasswordResetEmail({required String email}) async {
    sendPasswordResetCalls++;
    lastResetEmail = email;
    if (resetError != null) {
      throw resetError!;
    }
  }

  @override
  Future<void> sendEmailVerification() async {
    sendEmailVerificationCalls++;
    if (verifyEmailError != null) {
      throw verifyEmailError!;
    }
  }

  @override
  Future<void> reloadCurrentUser() async {
    reloadCalls++;
  }

  @override
  Future<void> signOut() async {
    signOutCalls++;
  }
}

class FakeAuthClient implements AuthClient {
  AuthSessionResponseDto? syncResponse;
  AuthSessionResponseDto? meResponse;
  AuthSessionResponseDto? confirmPasswordChangedResponse;
  Object? syncError;
  Object? meError;
  Object? confirmPasswordChangedError;
  Object? logoutError;

  int syncCalls = 0;
  int meCalls = 0;
  int confirmPasswordChangedCalls = 0;
  int logoutCalls = 0;

  @override
  Future<AuthSessionResponseDto> syncAuth({
    Map<String, Object?> extra = const {},
    CancelToken? cancelToken,
    Options? options,
    required SyncAuthRequestDto body,
  }) async {
    syncCalls++;
    if (syncError != null) {
      throw syncError!;
    }
    return syncResponse!;
  }

  @override
  Future<AuthSessionResponseDto> getAuthMe({
    Map<String, Object?> extra = const {},
    CancelToken? cancelToken,
    Options? options,
  }) async {
    meCalls++;
    if (meError != null) {
      throw meError!;
    }
    return meResponse!;
  }

  @override
  Future<AuthSessionResponseDto> confirmPasswordChanged({
    Map<String, Object?> extra = const {},
    CancelToken? cancelToken,
    Options? options,
  }) async {
    confirmPasswordChangedCalls++;
    if (confirmPasswordChangedError != null) {
      throw confirmPasswordChangedError!;
    }
    return confirmPasswordChangedResponse!;
  }

  @override
  Future<void> authControllerLogout({
    Map<String, Object?> extra = const {},
    CancelToken? cancelToken,
    Options? options,
  }) async {
    logoutCalls++;
    if (logoutError != null) {
      throw logoutError!;
    }
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

AuthSessionResponseDto buildSessionDto({
  String id = '550e8400-e29b-41d4-a716-446655440001',
  String name = 'Lucas Silva',
  String email = 'lucas@fonogames.app',
  bool emailVerified = true,
  AuthSessionResponseDtoUserRole role = AuthSessionResponseDtoUserRole.paciente,
  AuthSessionResponseDtoUserStatus status =
      AuthSessionResponseDtoUserStatus.active,
  bool mustChangePassword = false,
  bool mfaRequired = false,
  bool mfaEnabled = false,
  AuthSessionResponseDtoNextStep nextStep =
      AuthSessionResponseDtoNextStep.ready,
  bool mfaVerifiedForCurrentLogin = false,
}) {
  return AuthSessionResponseDto(
    user: AuthSessionResponseDtoUser(
      id: id,
      name: name,
      email: email,
      emailVerified: emailVerified,
      role: role,
      status: status,
      mustChangePassword: mustChangePassword,
      mfaRequired: mfaRequired,
      mfaEnabled: mfaEnabled,
      lastLoginAt: DateTime.utc(2026, 12, 22, 9, 0),
    ),
    nextStep: nextStep,
    mfaVerifiedForCurrentLogin: mfaVerifiedForCurrentLogin,
  );
}
