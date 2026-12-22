import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';

const String kFirebaseApiKey = String.fromEnvironment('FIREBASE_API_KEY');
const String kFirebaseAppId = String.fromEnvironment('FIREBASE_APP_ID');
const String kFirebaseMessagingSenderId = String.fromEnvironment(
  'FIREBASE_MESSAGING_SENDER_ID',
);
const String kFirebaseProjectId = String.fromEnvironment('FIREBASE_PROJECT_ID');
const String kFirebaseAuthEmulatorHost = String.fromEnvironment(
  'FIREBASE_AUTH_EMULATOR_HOST',
);

/// Resultado da inicialização do Firebase no boot do aplicativo.
class FirebaseBootstrapResult {
  const FirebaseBootstrapResult({
    required this.initialized,
    this.errorMessage,
  });

  final bool initialized;
  final String? errorMessage;
}

/// Inicializa o Firebase suportando `FirebaseOptions` via `--dart-define`
/// ou configuração nativa (`google-services.json` / `GoogleService-Info.plist`).
/// Nunca lança exceção não tratada no boot; retorna diagnóstico claro se ausente.
Future<FirebaseBootstrapResult> initializeFirebaseSafely() async {
  try {
    if (Firebase.apps.isEmpty) {
      final hasDartDefineOptions =
          kFirebaseApiKey.isNotEmpty &&
          kFirebaseAppId.isNotEmpty &&
          kFirebaseMessagingSenderId.isNotEmpty &&
          kFirebaseProjectId.isNotEmpty;

      if (hasDartDefineOptions) {
        await Firebase.initializeApp(
          options: const FirebaseOptions(
            apiKey: kFirebaseApiKey,
            appId: kFirebaseAppId,
            messagingSenderId: kFirebaseMessagingSenderId,
            projectId: kFirebaseProjectId,
          ),
        );
      } else {
        await Firebase.initializeApp();
      }
    }

    if (kFirebaseAuthEmulatorHost.isNotEmpty) {
      final parts = kFirebaseAuthEmulatorHost.split(':');
      if (parts.length == 2) {
        final host = parts[0].trim();
        final port = int.tryParse(parts[1].trim());
        if (host.isNotEmpty && port != null) {
          await FirebaseAuth.instance.useAuthEmulator(host, port);
        }
      }
    }

    return const FirebaseBootstrapResult(initialized: true);
  } catch (error) {
    return FirebaseBootstrapResult(
      initialized: false,
      errorMessage:
          'Firebase não configurado neste build. Adicione google-services.json '
          'ou informe FIREBASE_API_KEY, FIREBASE_APP_ID, '
          'FIREBASE_MESSAGING_SENDER_ID e FIREBASE_PROJECT_ID via --dart-define. '
          'Detalhe: $error',
    );
  }
}
