import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api/api_providers.dart';
import '../../../core/api/generated/api.dart';
import '../../../core/security/biometric_enrollment_storage.dart';
import '../../../core/security/secure_session_storage.dart';
import '../domain/auth_error_mapper.dart';
import '../domain/auth_validators.dart';
import 'biometric_auth_gateway.dart';
import 'firebase_auth_gateway.dart';

/// Repositório de autenticação mobile.
/// Orquestra Firebase Auth (identidade) + AuthClient gerado do OpenAPI (fonte de verdade)
/// + SessionStorage & BiometricEnrollmentStorage (cofre criptografado).
class AuthRepository {
  AuthRepository({
    required this._firebaseGateway,
    required this._authClient,
    required this._sessionStorage,
    this.dio,
    BiometricAuthGateway? biometricGateway,
    BiometricEnrollmentStorage? biometricStorage,
    DateTime Function()? clock,
  })  : _biometricGateway = biometricGateway ?? DefaultBiometricAuthGateway(),
        _biometricStorage =
            biometricStorage ?? SecureBiometricEnrollmentStorage(),
        _clock = clock ?? (() => DateTime.now().toUtc());

  final FirebaseAuthGateway _firebaseGateway;
  final AuthClient _authClient;
  final SessionStorage _sessionStorage;
  final Dio? dio;
  final BiometricAuthGateway _biometricGateway;
  final BiometricEnrollmentStorage _biometricStorage;
  final DateTime Function() _clock;

  Future<String?> readStoredToken() => _sessionStorage.readToken();

  Future<DateTime?> readLastActivityUtc() =>
      _sessionStorage.readLastActivityUtc();

  Future<void> touchActivity() => _sessionStorage.touchActivity(_clock());

  Future<bool> isBiometricAvailable() =>
      _biometricGateway.isBiometricAvailable();

  Future<BiometricEnrollmentRecord?> readBiometricEnrollment() =>
      _biometricStorage.readEnrollment();

  Future<bool> shouldPromptBiometricForUser(String userId) async {
    final available = await _biometricGateway.isBiometricAvailable();
    if (!available) {
      return false;
    }
    final existing = await _biometricStorage.readEnrollment();
    if (existing != null && existing.userId == userId) {
      return false;
    }
    final dismissed = await _biometricStorage.isPromptDismissed(userId);
    return !dismissed;
  }

  /// Garante isolamento em celulares compartilhados: ao entrar com outro usuário,
  /// remove qualquer credencial biométrica da conta anterior.
  Future<void> clearBiometricIfDifferentUser(String userId) async {
    final existing = await _biometricStorage.readEnrollment();
    if (existing != null && existing.userId != userId) {
      await _biometricStorage.clearEnrollment();
    }
  }

  Future<void> dismissBiometricPrompt(String userId) {
    return _biometricStorage.markPromptDismissed(userId);
  }

  /// Revalida sessão ativa na fonte de verdade interna (`GET /auth/me`).
  Future<AuthSessionResponseDto> restoreSession() async {
    final refreshedToken = await _firebaseGateway.getCurrentIdToken();
    if (refreshedToken != null && refreshedToken.isNotEmpty) {
      await _sessionStorage.saveToken(refreshedToken);
    }
    return _authClient.getAuthMe();
  }

  /// Faz login no Firebase, persiste o ID Token no cofre seguro e sincroniza via `POST /auth/sync`.
  Future<AuthSessionResponseDto> signInAndSync({
    required String email,
    required String password,
  }) async {
    final normalizedEmail = AuthValidators.normalizeEmail(email);
    final idToken = await _firebaseGateway.signInWithEmailAndPassword(
      email: normalizedEmail,
      password: password,
    );
    await _sessionStorage.saveToken(idToken);
    await _sessionStorage.touchActivity(_clock());
    return _authClient.syncAuth(body: const SyncAuthRequestDto());
  }

  /// Login federado com Google (OpenID Connect) -> Firebase Auth -> `POST /auth/sync`.
  /// Retorna `null` se o usuário cancelar a seleção de conta.
  Future<AuthSessionResponseDto?> signInWithGoogleAndSync() async {
    final idToken = await _firebaseGateway.signInWithGoogle();
    if (idToken == null || idToken.isEmpty) {
      return null;
    }
    await _sessionStorage.saveToken(idToken);
    await _sessionStorage.touchActivity(_clock());
    return _authClient.syncAuth(body: const SyncAuthRequestDto());
  }

  /// Ativa o acesso rápido por digital para o usuário autenticado:
  /// 1) confirma digital localmente; 2) gera par ECDSA P-256; 3) registra chave pública no backend;
  /// 4) persiste chave privada exclusivamente no `flutter_secure_storage`.
  Future<bool> enableBiometricForUser(AuthSessionResponseDtoUser user) async {
    final available = await _biometricGateway.isBiometricAvailable();
    if (!available) {
      throw const AuthFailure(
        code: 'biometric-unavailable',
        message: 'Este aparelho não possui biometria configurada.',
      );
    }

    final authenticated = await _biometricGateway.authenticate(
      localizedReason: 'Confirme sua digital para ativar o acesso rápido na FonoGames.',
    );
    if (!authenticated) {
      return false;
    }

    final keyPair = await _biometricGateway.generateKeyPair();
    final platform = _biometricGateway.currentPlatformLabel() == 'IOS'
        ? RegisterBiometricCredentialRequestDtoPlatform.ios
        : RegisterBiometricCredentialRequestDtoPlatform.android;

    final registered = await _authClient.registerBiometricCredential(
      body: RegisterBiometricCredentialRequestDto(
        publicKeySpki: keyPair.publicKeySpkiBase64,
        deviceLabel: _biometricGateway.currentDeviceLabel(),
        platform: platform,
      ),
    );

    await _biometricStorage.saveEnrollment(
      BiometricEnrollmentRecord(
        credentialId: registered.credentialId,
        userId: user.id,
        email: user.email,
        displayName: user.name,
        privateKeyBase64: keyPair.privateKeyBase64,
      ),
    );
    return true;
  }

  /// Reentrada rápida por digital usando Challenge-Response ECDSA P-256 + Firebase Custom Token.
  /// Retorna `null` se o usuário cancelar a leitura biométrica.
  Future<AuthSessionResponseDto?> signInWithBiometric() async {
    final enrollment = await _biometricStorage.readEnrollment();
    if (enrollment == null) {
      throw const AuthFailure(
        code: 'biometric-not-enrolled',
        message: 'Acesso por digital não configurado neste aparelho.',
      );
    }

    final authenticated = await _biometricGateway.authenticate(
      localizedReason: 'Use sua digital para entrar na FonoGames.',
    );
    if (!authenticated) {
      return null;
    }

    try {
      final challengeResponse = await _authClient.createBiometricChallenge(
        body: CreateBiometricChallengeRequestDto(
          credentialId: enrollment.credentialId,
        ),
      );

      final signature = await _biometricGateway.signChallenge(
        challenge: challengeResponse.challenge,
        privateKeyBase64: enrollment.privateKeyBase64,
      );

      final verified = await _authClient.verifyBiometricChallenge(
        body: VerifyBiometricChallengeRequestDto(
          credentialId: enrollment.credentialId,
          challengeId: challengeResponse.challengeId,
          signature: signature,
        ),
      );

      final freshIdToken = await _firebaseGateway.signInWithCustomToken(
        customToken: verified.customToken,
      );
      await _sessionStorage.saveToken(freshIdToken);
      await _sessionStorage.touchActivity(_clock());
      return await _authClient.getAuthMe();
    } on DioException catch (error) {
      final statusCode = error.response?.statusCode;
      if (statusCode == 401 || statusCode == 403) {
        // Credencial revogada ou conta inativa/bloqueada -> limpa vínculo local imediatamente (FR-009).
        await _biometricStorage.clearEnrollment();
      }
      rethrow;
    }
  }

  /// Desativa o acesso biométrico revogando no servidor (soft revoke) e limpando o cofre local.
  Future<void> disableBiometric() async {
    final existing = await _biometricStorage.readEnrollment();
    if (existing != null) {
      try {
        await _authClient.revokeBiometricCredential(
          credentialId: existing.credentialId,
        );
      } catch (_) {
        // Limpa vínculo local mesmo se já estiver revogado ou indisponível.
      }
    }
    await _biometricStorage.clearEnrollment();
  }

  /// Retoma apenas `POST /auth/sync` de forma idempotente quando o login Firebase
  /// já concluiu mas a sincronização inicial falhou por queda de rede.
  Future<AuthSessionResponseDto> retrySyncOnly() async {
    final token = await _firebaseGateway.getCurrentIdToken(forceRefresh: true);
    if (token != null && token.isNotEmpty) {
      await _sessionStorage.saveToken(token);
    }
    return _authClient.syncAuth(body: const SyncAuthRequestDto());
  }

  /// Atualiza a senha no Firebase, atualiza o ID Token no cofre e confirma via `POST /auth/password-changed`.
  Future<AuthSessionResponseDto> changePasswordAndConfirm({
    required String currentPassword,
    required String newPassword,
  }) async {
    await _firebaseGateway.updatePassword(
      currentPassword: currentPassword,
      newPassword: newPassword,
    );
    final refreshedToken = await _firebaseGateway.getCurrentIdToken(
      forceRefresh: true,
    );
    if (refreshedToken != null && refreshedToken.isNotEmpty) {
      await _sessionStorage.saveToken(refreshedToken);
    }
    await _sessionStorage.touchActivity(_clock());
    return _authClient.confirmPasswordChanged();
  }

  Future<void> resendEmailVerification() async {
    await _firebaseGateway.sendEmailVerification();
  }

  Future<AuthSessionResponseDto> reloadAndCheckSession() async {
    await _firebaseGateway.reloadCurrentUser();
    final refreshedToken = await _firebaseGateway.getCurrentIdToken(
      forceRefresh: true,
    );
    if (refreshedToken != null && refreshedToken.isNotEmpty) {
      await _sessionStorage.saveToken(refreshedToken);
    }
    return _authClient.getAuthMe();
  }

  Future<MfaSetupResponseDto> setupMfa() {
    return _authClient.setupMfa();
  }

  Future<AuthSessionResponseDto> verifyMfaCode(String code) async {
    final normalized = code.replaceAll(RegExp(r'\D'), '');
    if (dio != null) {
      final response = await dio!.post<Map<String, Object?>>(
        '/auth/mfa/verify',
        data: <String, Object?>{'code': normalized},
      );
      if (response.data != null) {
        return AuthSessionResponseDto.fromJson(response.data!);
      }
    } else {
      await _authClient.authControllerVerifyMfa();
    }
    return _authClient.getAuthMe();
  }

  /// Dispara recuperação de senha; trata `user-not-found` silenciosamente para manter resposta neutra.
  Future<void> sendPasswordReset({required String email}) async {
    final normalizedEmail = AuthValidators.normalizeEmail(email);
    try {
      await _firebaseGateway.sendPasswordResetEmail(email: normalizedEmail);
    } catch (error) {
      final mapped = AuthErrorMapper.fromError(error);
      if (mapped.code == 'invalid-credential') {
        return;
      }
      rethrow;
    }
  }

  /// Encerra sessão local (mantém enrollment biométrico do próprio usuário para reentrada rápida)
  /// e notifica `POST /auth/logout` em best-effort.
  Future<void> logout({bool notifyBackend = true}) async {
    if (notifyBackend) {
      try {
        final token = await _sessionStorage.readToken();
        if (token != null && token.isNotEmpty) {
          await _authClient.authControllerLogout();
        }
      } catch (_) {
        // Logout local é obrigatório mesmo offline ou com token já revogado.
      }
    }

    try {
      await _firebaseGateway.signOut();
    } catch (_) {
      // Garante limpeza do cofre mesmo se SDK Firebase falhar.
    }

    await _sessionStorage.clear();
  }
}

final firebaseAuthGatewayProvider = Provider<FirebaseAuthGateway>((ref) {
  return DefaultFirebaseAuthGateway();
});

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(
    firebaseGateway: ref.watch(firebaseAuthGatewayProvider),
    authClient: ref.watch(authClientProvider),
    sessionStorage: ref.watch(sessionStorageProvider),
    dio: ref.watch(dioProvider),
    biometricGateway: ref.watch(biometricAuthGatewayProvider),
    biometricStorage: ref.watch(biometricEnrollmentStorageProvider),
  );
});
