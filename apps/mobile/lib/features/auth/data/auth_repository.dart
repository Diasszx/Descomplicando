import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api/api_providers.dart';
import '../../../core/api/generated/api.dart';
import '../../../core/security/secure_session_storage.dart';
import '../domain/auth_error_mapper.dart';
import '../domain/auth_validators.dart';
import 'firebase_auth_gateway.dart';

/// Repositório de autenticação mobile.
/// Orquestra Firebase Auth (identidade) + AuthClient gerado do OpenAPI (fonte de verdade)
/// + SessionStorage (cofre criptografado).
class AuthRepository {
  AuthRepository({
    required this._firebaseGateway,
    required this._authClient,
    required this._sessionStorage,
    DateTime Function()? clock,
  }) : _clock = clock ?? (() => DateTime.now().toUtc());

  final FirebaseAuthGateway _firebaseGateway;
  final AuthClient _authClient;
  final SessionStorage _sessionStorage;
  final DateTime Function() _clock;

  Future<String?> readStoredToken() => _sessionStorage.readToken();

  Future<DateTime?> readLastActivityUtc() =>
      _sessionStorage.readLastActivityUtc();

  Future<void> touchActivity() => _sessionStorage.touchActivity(_clock());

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

  /// Encerra sessão local (sempre limpa cofre e Firebase) e notifica `POST /auth/logout` em best-effort.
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
  );
});
