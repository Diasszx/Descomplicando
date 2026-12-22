import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/features/auth/domain/auth_error_mapper.dart';

void main() {
  group('AuthErrorMapper', () {
    test('retorna mensagem neutra idêntica para user-not-found e wrong-password', () {
      final notFound = AuthErrorMapper.fromFirebaseCode('user-not-found');
      final wrongPass = AuthErrorMapper.fromFirebaseCode('wrong-password');
      final invalidCred = AuthErrorMapper.fromFirebaseCode('invalid-credential');

      expect(notFound.message, AuthErrorMapper.invalidCredentialsMessage);
      expect(wrongPass.message, AuthErrorMapper.invalidCredentialsMessage);
      expect(invalidCred.message, AuthErrorMapper.invalidCredentialsMessage);
    });

    test('mapeia too-many-requests e HTTP 429 para aviso de limite de tentativas', () {
      final fbRateLimit = AuthErrorMapper.fromFirebaseCode('too-many-requests');
      final dioRateLimit = AuthErrorMapper.fromDioException(
        DioException(
          requestOptions: RequestOptions(path: '/auth/sync'),
          response: Response(
            requestOptions: RequestOptions(path: '/auth/sync'),
            statusCode: 429,
          ),
          type: DioExceptionType.badResponse,
        ),
      );

      expect(fbRateLimit.message, AuthErrorMapper.tooManyRequestsMessage);
      expect(dioRateLimit.message, AuthErrorMapper.tooManyRequestsMessage);
    });

    test('marca erros de rede como isNetworkError sem limpar sessão', () {
      final failure = AuthErrorMapper.fromDioException(
        DioException(
          requestOptions: RequestOptions(path: '/auth/me'),
          type: DioExceptionType.connectionError,
        ),
      );

      expect(failure.isNetworkError, isTrue);
      expect(failure.shouldClearSession, isFalse);
      expect(failure.message, AuthErrorMapper.networkErrorMessage);
    });

    test('marca HTTP 401 e 403 ACCOUNT_INACTIVE para limpeza de sessão', () {
      final unauth = AuthErrorMapper.fromDioException(
        DioException(
          requestOptions: RequestOptions(path: '/auth/me'),
          response: Response(
            requestOptions: RequestOptions(path: '/auth/me'),
            statusCode: 401,
          ),
          type: DioExceptionType.badResponse,
        ),
      );
      final inactive = AuthErrorMapper.fromDioException(
        DioException(
          requestOptions: RequestOptions(path: '/auth/me'),
          response: Response(
            requestOptions: RequestOptions(path: '/auth/me'),
            statusCode: 403,
            data: {'code': 'ACCOUNT_INACTIVE'},
          ),
          type: DioExceptionType.badResponse,
        ),
      );

      expect(unauth.shouldClearSession, isTrue);
      expect(inactive.shouldClearSession, isTrue);
      expect(inactive.message, AuthErrorMapper.accountInactiveMessage);
    });
  });
}
