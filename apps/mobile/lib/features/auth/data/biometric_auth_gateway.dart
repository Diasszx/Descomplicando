import 'dart:convert';
import 'dart:io';

import 'package:cryptography/cryptography.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:local_auth/local_auth.dart';

@immutable
class BiometricKeyPairData {
  const BiometricKeyPairData({
    required this.publicKeySpkiBase64,
    required this.privateKeyBase64,
  });

  final String publicKeySpkiBase64;
  final String privateKeyBase64;
}

/// Abstração testável sobre `local_auth` + criptografia assimétrica Ed25519 (`cryptography`).
abstract interface class BiometricAuthGateway {
  Future<bool> isBiometricAvailable();
  Future<bool> authenticate({required String localizedReason});
  Future<BiometricKeyPairData> generateKeyPair();
  Future<String> signChallenge({
    required String challenge,
    required String privateKeyBase64,
  });
  String currentPlatformLabel();
  String currentDeviceLabel();
}

class DefaultBiometricAuthGateway implements BiometricAuthGateway {
  DefaultBiometricAuthGateway({LocalAuthentication? localAuth})
      : _localAuth = localAuth ?? LocalAuthentication();

  final LocalAuthentication _localAuth;
  final Ed25519 _ed25519 = Ed25519();

  /// Cabeçalho SPKI DER padrão (RFC 8410) para chave pública Ed25519 (12 bytes + 32 bytes = 44 bytes).
  static const List<int> _ed25519SpkiPrefix = <int>[
    0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00,
  ];

  @override
  Future<bool> isBiometricAvailable() async {
    try {
      final isSupported = await _localAuth.isDeviceSupported();
      final canCheck = await _localAuth.canCheckBiometrics;
      if (!isSupported || !canCheck) {
        return false;
      }
      final available = await _localAuth.getAvailableBiometrics();
      return available.isNotEmpty;
    } catch (_) {
      return false;
    }
  }

  @override
  Future<bool> authenticate({required String localizedReason}) async {
    try {
      return await _localAuth.authenticate(
        localizedReason: localizedReason,
        options: const AuthenticationOptions(
          biometricOnly: true,
          stickyAuth: true,
        ),
      );
    } catch (_) {
      return false;
    }
  }

  @override
  Future<BiometricKeyPairData> generateKeyPair() async {
    final keyPair = await _ed25519.newKeyPair();
    final extracted = await keyPair.extract();
    final publicKey = await keyPair.extractPublicKey();

    final spkiBytes = <int>[
      ..._ed25519SpkiPrefix,
      ...publicKey.bytes,
    ];

    return BiometricKeyPairData(
      publicKeySpkiBase64: base64Encode(spkiBytes),
      privateKeyBase64: base64Encode(extracted.bytes),
    );
  }

  @override
  Future<String> signChallenge({
    required String challenge,
    required String privateKeyBase64,
  }) async {
    final seedBytes = base64Decode(privateKeyBase64);
    final keyPair = await _ed25519.newKeyPairFromSeed(seedBytes);
    final signature = await _ed25519.sign(
      utf8.encode(challenge),
      keyPair: keyPair,
    );
    return base64Encode(signature.bytes);
  }

  @override
  String currentPlatformLabel() {
    if (!kIsWeb && Platform.isIOS) {
      return 'IOS';
    }
    return 'ANDROID';
  }

  @override
  String currentDeviceLabel() {
    if (!kIsWeb && Platform.isIOS) {
      return 'Dispositivo iOS';
    }
    return 'Dispositivo Android';
  }
}

final biometricAuthGatewayProvider = Provider<BiometricAuthGateway>((ref) {
  return DefaultBiometricAuthGateway();
});
