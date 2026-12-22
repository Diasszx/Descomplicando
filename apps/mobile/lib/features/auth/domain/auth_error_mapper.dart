import 'package:dio/dio.dart';
import 'package:firebase_auth/firebase_auth.dart';

/// Exceção controlada de autenticação para facilitar testes sem depender
/// diretamente de instâncias concretas do SDK Firebase.
class AuthFailure implements Exception {
  const AuthFailure({
    required this.code,
    required this.message,
    this.isNetworkError = false,
    this.shouldClearSession = false,
  });

  final String code;
  final String message;
  final bool isNetworkError;
  final bool shouldClearSession;

  @override
  String toString() => 'AuthFailure(code: $code, message: $message)';
}

/// Mapeia erros do Firebase Auth e da API (Dio) para mensagens neutras e acolhedoras em pt-BR.
/// Nunca revela se um e-mail existe na base nem expõe tokens/detalhes internos.
abstract final class AuthErrorMapper {
  static const String invalidCredentialsMessage =
      'E-mail ou senha incorretos. Confira seus dados e tente novamente.';
  static const String tooManyRequestsMessage =
      'Muitas tentativas seguidas. Aguarde alguns instantes antes de tentar novamente.';
  static const String accountInactiveMessage =
      'Sua conta está inativa no momento. Fale com seu fonoaudiólogo ou suporte.';
  static const String sessionExpiredMessage =
      'Sua sessão expirou. Faça login novamente para continuar.';
  static const String inactivityExpiredMessage =
      'Sua sessão foi encerrada após 30 minutos de inatividade. Faça login novamente.';
  static const String networkErrorMessage =
      'Sem conexão no momento. Verifique sua internet e tente novamente.';
  static const String roleBlockedMessage =
      'O aplicativo mobile é exclusivo para pacientes e usuários autônomos. '
      'Para acesso profissional ou administrativo, utilize o portal web.';
  static const String mfaUnsupportedMessage =
      'Esta conta possui verificação em duas etapas (MFA) ativa. '
      'Para concluir o acesso com segurança, utilize o portal web.';
  static const String neutralPasswordResetMessage =
      'Se o e-mail informado estiver cadastrado, enviaremos as instruções '
      'para redefinir sua senha.';
  static const String genericErrorMessage =
      'Não foi possível concluir a operação agora. Tente novamente em instantes.';

  static AuthFailure fromError(Object error) {
    if (error is AuthFailure) {
      return error;
    }

    if (error is FirebaseAuthException) {
      return fromFirebaseCode(error.code);
    }

    if (error is DioException) {
      return fromDioException(error);
    }

    return const AuthFailure(
      code: 'unknown',
      message: genericErrorMessage,
    );
  }

  static AuthFailure fromFirebaseCode(String code) {
    switch (code) {
      case 'invalid-credential':
      case 'user-not-found':
      case 'wrong-password':
      case 'invalid-email':
        return const AuthFailure(
          code: 'invalid-credential',
          message: invalidCredentialsMessage,
        );
      case 'too-many-requests':
        return const AuthFailure(
          code: 'too-many-requests',
          message: tooManyRequestsMessage,
        );
      case 'user-disabled':
        return const AuthFailure(
          code: 'user-disabled',
          message: accountInactiveMessage,
          shouldClearSession: true,
        );
      case 'network-request-failed':
        return const AuthFailure(
          code: 'network-request-failed',
          message: networkErrorMessage,
          isNetworkError: true,
        );
      case 'requires-recent-login':
        return const AuthFailure(
          code: 'requires-recent-login',
          message: sessionExpiredMessage,
          shouldClearSession: true,
        );
      case 'weak-password':
        return const AuthFailure(
          code: 'weak-password',
          message:
              'A senha escolhida não atende aos critérios mínimos de segurança.',
        );
      default:
        return AuthFailure(
          code: code,
          message: genericErrorMessage,
        );
    }
  }

  static AuthFailure fromDioException(DioException error) {
    final statusCode = error.response?.statusCode;

    if (error.type == DioExceptionType.connectionError ||
        error.type == DioExceptionType.connectionTimeout ||
        error.type == DioExceptionType.receiveTimeout ||
        error.type == DioExceptionType.sendTimeout) {
      return const AuthFailure(
        code: 'network-error',
        message: networkErrorMessage,
        isNetworkError: true,
      );
    }

    if (statusCode == 401) {
      return const AuthFailure(
        code: 'unauthorized',
        message: sessionExpiredMessage,
        shouldClearSession: true,
      );
    }

    if (statusCode == 403) {
      final apiCode = _extractApiErrorCode(error.response?.data);
      if (apiCode == 'ACCOUNT_INACTIVE') {
        return const AuthFailure(
          code: 'ACCOUNT_INACTIVE',
          message: accountInactiveMessage,
          shouldClearSession: true,
        );
      }
      return const AuthFailure(
        code: 'forbidden',
        message: accountInactiveMessage,
        shouldClearSession: true,
      );
    }

    if (statusCode == 429) {
      return const AuthFailure(
        code: 'rate-limited',
        message: tooManyRequestsMessage,
      );
    }

    return const AuthFailure(
      code: 'api-error',
      message: genericErrorMessage,
    );
  }

  static String? _extractApiErrorCode(Object? data) {
    if (data is Map<Object?, Object?>) {
      final code = data['code'];
      if (code is String && code.isNotEmpty) {
        return code;
      }
    }
    return null;
  }
}
