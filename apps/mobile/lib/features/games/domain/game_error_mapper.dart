import 'package:dio/dio.dart';

class GameErrorInfo {
  const GameErrorInfo({
    required this.message,
    this.isAccessRevoked = false,
    this.isNotFound = false,
    this.isUnauthorized = false,
  });

  final String message;
  final bool isAccessRevoked;
  final bool isNotFound;
  final bool isUnauthorized;
}

/// Traduz exceções HTTP/rede do módulo de jogos em mensagens acolhedoras e acionáveis.
abstract final class GameErrorMapper {
  static GameErrorInfo map(Object error) {
    if (error is DioException) {
      final statusCode = error.response?.statusCode;
      final serverMessage = _extractServerMessage(error.response?.data);

      if (statusCode == 401) {
        return const GameErrorInfo(
          message: 'Sua sessão expirou. Faça login novamente para continuar.',
          isUnauthorized: true,
        );
      }

      if (statusCode == 403) {
        return GameErrorInfo(
          message: serverMessage ??
              'Este jogo ou nível não está liberado no seu plano terapêutico ativo.',
          isAccessRevoked: true,
        );
      }

      if (statusCode == 404) {
        return GameErrorInfo(
          message: serverMessage ?? 'Este jogo não está mais disponível no momento.',
          isNotFound: true,
        );
      }

      if (error.type == DioExceptionType.connectionTimeout ||
          error.type == DioExceptionType.receiveTimeout ||
          error.type == DioExceptionType.sendTimeout ||
          error.type == DioExceptionType.connectionError) {
        return const GameErrorInfo(
          message: 'Sem conexão com a internet no momento. Verifique sua rede e tente novamente.',
        );
      }

      if (serverMessage != null && serverMessage.isNotEmpty) {
        return GameErrorInfo(message: serverMessage);
      }
    }

    return const GameErrorInfo(
      message: 'Não foi possível completar esta ação agora. Tente novamente.',
    );
  }

  static String? _extractServerMessage(Object? data) {
    if (data is Map<String, Object?>) {
      final raw = data['message'];
      if (raw is String && raw.trim().isNotEmpty) {
        return raw.trim();
      }
      if (raw is List && raw.isNotEmpty && raw.first is String) {
        return (raw.first as String).trim();
      }
    }
    return null;
  }
}
