import 'package:dio/dio.dart';
import '../security/secure_session_storage.dart';

/// Base URL padrão: 10.0.2.2 aponta para o localhost da máquina host no Emulador Android.
/// Sobrescreva em build/run com: --dart-define=API_BASE_URL=https://sua-api.com
const String kApiBaseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: 'http://10.0.2.2:3000',
);

Dio createFonoDio({
  required SessionStorage sessionStorage,
  String baseUrl = kApiBaseUrl,
}) {
  final dio = Dio(
    BaseOptions(
      baseUrl: baseUrl,
      connectTimeout: const Duration(seconds: 15),
      receiveTimeout: const Duration(seconds: 15),
      headers: const <String, Object>{
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    ),
  );

  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) async {
        final token = await sessionStorage.readToken();
        if (token != null && token.isNotEmpty) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        handler.next(options);
      },
    ),
  );

  return dio;
}
