import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

@immutable
class BiometricEnrollmentRecord {
  const BiometricEnrollmentRecord({
    required this.credentialId,
    required this.userId,
    required this.email,
    required this.displayName,
    required this.privateKeyBase64,
  });

  factory BiometricEnrollmentRecord.fromJson(Map<String, Object?> json) {
    return BiometricEnrollmentRecord(
      credentialId: json['credentialId'] as String,
      userId: json['userId'] as String,
      email: json['email'] as String,
      displayName: json['displayName'] as String,
      privateKeyBase64: json['privateKeyBase64'] as String,
    );
  }

  final String credentialId;
  final String userId;
  final String email;
  final String displayName;
  final String privateKeyBase64;

  Map<String, Object?> toJson() => <String, Object?>{
        'credentialId': credentialId,
        'userId': userId,
        'email': email,
        'displayName': displayName,
        'privateKeyBase64': privateKeyBase64,
      };
}

/// Cofre seguro dedicado para credenciais biométricas do dispositivo.
/// Usa exclusivamente [FlutterSecureStorage] (nunca SharedPreferences).
abstract interface class BiometricEnrollmentStorage {
  Future<BiometricEnrollmentRecord?> readEnrollment();
  Future<void> saveEnrollment(BiometricEnrollmentRecord record);
  Future<void> clearEnrollment();
  Future<bool> isPromptDismissed(String userId);
  Future<void> markPromptDismissed(String userId);
}

class SecureBiometricEnrollmentStorage implements BiometricEnrollmentStorage {
  SecureBiometricEnrollmentStorage({FlutterSecureStorage? storage})
      : _storage = storage ?? const FlutterSecureStorage();

  static const String _enrollmentKey = 'fono_biometric_enrollment_v1';
  static const String _dismissedKey = 'fono_biometric_prompt_dismissed_v1';

  final FlutterSecureStorage _storage;

  @override
  Future<BiometricEnrollmentRecord?> readEnrollment() async {
    try {
      final raw = await _storage.read(key: _enrollmentKey);
      if (raw == null || raw.isEmpty) {
        return null;
      }
      final decoded = jsonDecode(raw);
      if (decoded is Map<String, Object?>) {
        return BiometricEnrollmentRecord.fromJson(decoded);
      }
    } catch (_) {
      // Falha de leitura no cofre ou ambiente sem plugin nativo nunca deve bloquear o login.
    }
    return null;
  }

  @override
  Future<void> saveEnrollment(BiometricEnrollmentRecord record) async {
    await _storage.write(
      key: _enrollmentKey,
      value: jsonEncode(record.toJson()),
    );
  }

  @override
  Future<void> clearEnrollment() async {
    try {
      await _storage.delete(key: _enrollmentKey);
    } catch (_) {
      // Best-effort cleanup
    }
  }

  @override
  Future<bool> isPromptDismissed(String userId) async {
    final dismissed = await _readDismissedUsers();
    return dismissed.contains(userId);
  }

  @override
  Future<void> markPromptDismissed(String userId) async {
    try {
      final dismissed = await _readDismissedUsers();
      dismissed.add(userId);
      await _storage.write(
        key: _dismissedKey,
        value: jsonEncode(dismissed.toList(growable: false)),
      );
    } catch (_) {
      // Best-effort
    }
  }

  Future<Set<String>> _readDismissedUsers() async {
    try {
      final raw = await _storage.read(key: _dismissedKey);
      if (raw == null || raw.isEmpty) {
        return <String>{};
      }
      final decoded = jsonDecode(raw);
      if (decoded is List<Object?>) {
        return decoded.whereType<String>().toSet();
      }
    } catch (_) {
      // Ignora estado corrompido ou ausência de plugin nativo em testes.
    }
    return <String>{};
  }
}

final biometricEnrollmentStorageProvider =
    Provider<BiometricEnrollmentStorage>((ref) {
  return SecureBiometricEnrollmentStorage();
});
