import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Contrato abstrato de cofre criptografado para facilitar testes unitários.
abstract interface class SessionStorage {
  Future<void> saveToken(String token);
  Future<String?> readToken();
  Future<void> touchActivity(DateTime utcNow);
  Future<DateTime?> readLastActivityUtc();
  Future<void> clear();
}

/// Implementação oficial sobre `flutter_secure_storage` (Keystore / Keychain).
/// Persiste estritamente o ID Token e o timestamp UTC de última atividade.
class SecureSessionStorage implements SessionStorage {
  SecureSessionStorage({FlutterSecureStorage? storage})
      : _storage = storage ?? const FlutterSecureStorage();

  static const String tokenKey = 'fono_firebase_id_token';
  static const String lastActivityKey = 'fono_last_activity_at_utc';

  final FlutterSecureStorage _storage;

  @override
  Future<void> saveToken(String token) async {
    await _storage.write(key: tokenKey, value: token);
  }

  @override
  Future<String?> readToken() async {
    return _storage.read(key: tokenKey);
  }

  @override
  Future<void> touchActivity(DateTime utcNow) async {
    await _storage.write(
      key: lastActivityKey,
      value: utcNow.toUtc().toIso8601String(),
    );
  }

  @override
  Future<DateTime?> readLastActivityUtc() async {
    final raw = await _storage.read(key: lastActivityKey);
    if (raw == null || raw.isEmpty) {
      return null;
    }
    return DateTime.tryParse(raw)?.toUtc();
  }

  @override
  Future<void> clear() async {
    await _storage.delete(key: tokenKey);
    await _storage.delete(key: lastActivityKey);
  }
}
