import 'package:dio/dio.dart';
import 'package:fono_mobile/core/api/generated/api.dart';
import 'package:fono_mobile/core/security/biometric_enrollment_storage.dart';
import 'package:fono_mobile/core/security/secure_session_storage.dart';
import 'package:fono_mobile/features/auth/data/biometric_auth_gateway.dart';
import 'package:fono_mobile/features/auth/data/firebase_auth_gateway.dart';

class InMemoryBiometricEnrollmentStorage implements BiometricEnrollmentStorage {
  BiometricEnrollmentRecord? enrollment;
  final Set<String> dismissedUsers = <String>{};
  int clearCalls = 0;

  @override
  Future<BiometricEnrollmentRecord?> readEnrollment() async => enrollment;

  @override
  Future<void> saveEnrollment(BiometricEnrollmentRecord record) async {
    enrollment = record;
  }

  @override
  Future<void> clearEnrollment() async {
    clearCalls++;
    enrollment = null;
  }

  @override
  Future<bool> isPromptDismissed(String userId) async =>
      dismissedUsers.contains(userId);

  @override
  Future<void> markPromptDismissed(String userId) async {
    dismissedUsers.add(userId);
  }
}

class FakeBiometricAuthGateway implements BiometricAuthGateway {
  bool available = true;
  bool authenticateResult = true;
  int authenticateCalls = 0;
  int generateKeyPairCalls = 0;
  int signCalls = 0;

  @override
  Future<bool> isBiometricAvailable() async => available;

  @override
  Future<bool> authenticate({required String localizedReason}) async {
    authenticateCalls++;
    return authenticateResult;
  }

  @override
  Future<BiometricKeyPairData> generateKeyPair() async {
    generateKeyPairCalls++;
    return BiometricKeyPairData(
      publicKeySpkiBase64: 'A' * 92,
      privateKeyBase64: 'B' * 92,
    );
  }

  @override
  Future<String> signChallenge({
    required String challenge,
    required String privateKeyBase64,
  }) async {
    signCalls++;
    return 'C' * 88;
  }

  @override
  String currentPlatformLabel() => 'ANDROID';

  @override
  String currentDeviceLabel() => 'Pixel Test';
}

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
  String? googleTokenToReturn = 'fake-google-firebase-id-token';
  String customTokenExchangeReturn = 'fake-biometric-firebase-id-token';
  Object? signInError;
  Object? googleSignInError;
  Object? customTokenError;
  Object? updatePasswordError;
  Object? resetError;
  Object? verifyEmailError;

  int signInCalls = 0;
  int googleSignInCalls = 0;
  int customTokenSignInCalls = 0;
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
  Future<String?> signInWithGoogle() async {
    googleSignInCalls++;
    if (googleSignInError != null) {
      throw googleSignInError!;
    }
    return googleTokenToReturn;
  }

  @override
  Future<String> signInWithCustomToken({required String customToken}) async {
    customTokenSignInCalls++;
    if (customTokenError != null) {
      throw customTokenError!;
    }
    return customTokenExchangeReturn;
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
  int registerBiometricCalls = 0;
  int challengeBiometricCalls = 0;
  int verifyBiometricCalls = 0;
  int revokeBiometricCalls = 0;
  Object? verifyBiometricError;

  @override
  Future<BiometricCredentialResponseDto> registerBiometricCredential({
    Map<String, Object?> extra = const {},
    CancelToken? cancelToken,
    Options? options,
    required RegisterBiometricCredentialRequestDto body,
  }) async {
    registerBiometricCalls++;
    return BiometricCredentialResponseDto(
      credentialId: '770e8400-e29b-41d4-a716-446655440099',
      deviceLabel: '${body.deviceLabel ?? 'Pixel Test'}',
      platform: BiometricCredentialResponseDtoPlatform.android,
      status: BiometricCredentialResponseDtoStatus.active,
      createdAt: DateTime.utc(2026, 12, 22, 18),
      lastUsedAt: null,
    );
  }

  @override
  Future<CreateBiometricChallengeResponseDto> createBiometricChallenge({
    Map<String, Object?> extra = const {},
    CancelToken? cancelToken,
    Options? options,
    required CreateBiometricChallengeRequestDto body,
  }) async {
    challengeBiometricCalls++;
    return CreateBiometricChallengeResponseDto(
      challengeId: '880e8400-e29b-41d4-a716-446655440088',
      challenge: 'challenge-nonce-base64url-test-123456',
      expiresAt: DateTime.utc(2026, 12, 22, 18, 2),
    );
  }

  @override
  Future<VerifyBiometricChallengeResponseDto> verifyBiometricChallenge({
    Map<String, Object?> extra = const {},
    CancelToken? cancelToken,
    Options? options,
    required VerifyBiometricChallengeRequestDto body,
  }) async {
    verifyBiometricCalls++;
    if (verifyBiometricError != null) {
      throw verifyBiometricError!;
    }
    final s = meResponse ?? buildSessionDto();
    return VerifyBiometricChallengeResponseDto(
      customToken: 'firebase-custom-token-0123456789abcdef',
      session: VerifyBiometricChallengeResponseDtoSession(
        user: VerifyBiometricChallengeResponseDtoSessionUser(
          id: s.user.id,
          name: s.user.name,
          email: s.user.email,
          emailVerified: s.user.emailVerified,
          role: VerifyBiometricChallengeResponseDtoSessionUserRole.paciente,
          status: VerifyBiometricChallengeResponseDtoSessionUserStatus.active,
          mustChangePassword: s.user.mustChangePassword,
          mfaRequired: s.user.mfaRequired,
          mfaEnabled: s.user.mfaEnabled,
          lastLoginAt: s.user.lastLoginAt,
        ),
        nextStep: VerifyBiometricChallengeResponseDtoSessionNextStep.ready,
        mfaVerifiedForCurrentLogin: false,
      ),
    );
  }

  @override
  Future<RevokeBiometricCredentialResponseDto> revokeBiometricCredential({
    Map<String, Object?> extra = const {},
    CancelToken? cancelToken,
    Options? options,
    required String credentialId,
  }) async {
    revokeBiometricCalls++;
    return const RevokeBiometricCredentialResponseDto(revoked: true);
  }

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
