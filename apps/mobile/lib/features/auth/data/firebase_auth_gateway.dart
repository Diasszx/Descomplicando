import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:google_sign_in/google_sign_in.dart';
import '../domain/auth_error_mapper.dart';

/// Abstração testável sobre o Firebase Authentication SDK + Google Sign-In (OIDC).
abstract interface class FirebaseAuthGateway {
  Future<String> signInWithEmailAndPassword({
    required String email,
    required String password,
  });

  /// Executa login com Google (OpenID Connect) e troca pelo Firebase ID Token.
  /// Retorna `null` quando o usuário cancela voluntariamente a seleção de conta.
  Future<String?> signInWithGoogle();

  /// Autentica usando Firebase Custom Token emitido pelo backend após verificação biométrica.
  Future<String> signInWithCustomToken({required String customToken});

  Future<String?> getCurrentIdToken({bool forceRefresh = false});

  Future<void> updatePassword({
    required String currentPassword,
    required String newPassword,
  });

  Future<void> sendPasswordResetEmail({required String email});

  Future<void> sendEmailVerification();

  Future<void> reloadCurrentUser();

  Future<void> signOut();
}

class DefaultFirebaseAuthGateway implements FirebaseAuthGateway {
  DefaultFirebaseAuthGateway({
    FirebaseAuth? firebaseAuth,
    GoogleSignIn? googleSignIn,
  })  : _firebaseAuthOverride = firebaseAuth,
        _googleSignIn = googleSignIn ?? GoogleSignIn(scopes: const ['email', 'profile']);

  final FirebaseAuth? _firebaseAuthOverride;
  final GoogleSignIn _googleSignIn;

  FirebaseAuth _requireAuth() {
    if (_firebaseAuthOverride != null) {
      return _firebaseAuthOverride;
    }
    if (Firebase.apps.isEmpty) {
      throw const AuthFailure(
        code: 'firebase-not-configured',
        message:
            'Serviço de autenticação não configurado neste build. Verifique as credenciais do Firebase.',
      );
    }
    return FirebaseAuth.instance;
  }

  @override
  Future<String> signInWithEmailAndPassword({
    required String email,
    required String password,
  }) async {
    final auth = _requireAuth();
    final credential = await auth.signInWithEmailAndPassword(
      email: email,
      password: password,
    );
    final token = await credential.user?.getIdToken(true);
    if (token == null || token.isEmpty) {
      throw const AuthFailure(
        code: 'empty-id-token',
        message: AuthErrorMapper.sessionExpiredMessage,
      );
    }
    return token;
  }

  @override
  Future<String?> signInWithGoogle() async {
    final auth = _requireAuth();
    final googleAccount = await _googleSignIn.signIn();
    if (googleAccount == null) {
      // Usuário cancelou a janela de seleção da conta Google.
      return null;
    }

    final googleAuth = await googleAccount.authentication;
    final credential = GoogleAuthProvider.credential(
      accessToken: googleAuth.accessToken,
      idToken: googleAuth.idToken,
    );

    final userCredential = await auth.signInWithCredential(credential);
    final token = await userCredential.user?.getIdToken(true);
    if (token == null || token.isEmpty) {
      throw const AuthFailure(
        code: 'empty-id-token',
        message: AuthErrorMapper.sessionExpiredMessage,
      );
    }
    return token;
  }

  @override
  Future<String> signInWithCustomToken({required String customToken}) async {
    final auth = _requireAuth();
    final userCredential = await auth.signInWithCustomToken(customToken);
    final token = await userCredential.user?.getIdToken(true);
    if (token == null || token.isEmpty) {
      throw const AuthFailure(
        code: 'empty-id-token',
        message: AuthErrorMapper.sessionExpiredMessage,
      );
    }
    return token;
  }

  @override
  Future<String?> getCurrentIdToken({bool forceRefresh = false}) async {
    if (_firebaseAuthOverride == null && Firebase.apps.isEmpty) {
      return null;
    }
    final user = _requireAuth().currentUser;
    if (user == null) {
      return null;
    }
    return user.getIdToken(forceRefresh);
  }

  @override
  Future<void> updatePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    final auth = _requireAuth();
    final user = auth.currentUser;
    final email = user?.email;
    if (user == null || email == null || email.isEmpty) {
      throw const AuthFailure(
        code: 'requires-recent-login',
        message: AuthErrorMapper.sessionExpiredMessage,
        shouldClearSession: true,
      );
    }

    final credential = EmailAuthProvider.credential(
      email: email,
      password: currentPassword,
    );
    await user.reauthenticateWithCredential(credential);
    await user.updatePassword(newPassword);
  }

  @override
  Future<void> sendPasswordResetEmail({required String email}) async {
    final auth = _requireAuth();
    await auth.sendPasswordResetEmail(email: email);
  }

  @override
  Future<void> sendEmailVerification() async {
    final auth = _requireAuth();
    final user = auth.currentUser;
    if (user == null) {
      throw const AuthFailure(
        code: 'requires-recent-login',
        message: AuthErrorMapper.sessionExpiredMessage,
        shouldClearSession: true,
      );
    }
    await user.sendEmailVerification();
  }

  @override
  Future<void> reloadCurrentUser() async {
    final auth = _requireAuth();
    await auth.currentUser?.reload();
  }

  @override
  Future<void> signOut() async {
    if (_firebaseAuthOverride == null && Firebase.apps.isEmpty) {
      return;
    }
    await _requireAuth().signOut();
  }
}
