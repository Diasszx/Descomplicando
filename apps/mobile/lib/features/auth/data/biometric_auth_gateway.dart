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

/// Abstração testável sobre `local_auth` + criptografia ECDSA P-256 (`cryptography`).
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
  final Ecdsa _ecdsa = Ecdsa.p256(Sha256());

  /// Cabeçalho SPKI DER padrão (RFC 5480) para chave pública EC prime256v1 (P-256) descomprimida.
  static const List<int> _p256SpkiPrefix = <int>[
    0x30, 0x59, 0x30, 0x13, 0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02,
    0x01, 0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07, 0x03,
    0x42, 0x00,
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
    final keyPair = await _ecdsa.newKeyPair();
    final extracted = await keyPair.extract();
    final publicKey = extracted.publicKey;

    final spkiBytes = <int>[
      ..._p256SpkiPrefix,
      0x04, // ponto não-comprimido (0x04 || X || Y)
      ..._padTo32Bytes(publicKey.x),
      ..._padTo32Bytes(publicKey.y),
    ];

    final privatePayload = jsonEncode(<String, String>{
      'd': base64Encode(extracted.d),
      'x': base64Encode(publicKey.x),
      'y': base64Encode(publicKey.y),
    });

    return BiometricKeyPairData(
      publicKeySpkiBase64: base64Encode(spkiBytes),
      privateKeyBase64: base64Encode(utf8.encode(privatePayload)),
    );
  }

  @override
  Future<String> signChallenge({
    required String challenge,
    required String privateKeyBase64,
  }) async {
    final decodedMap =
        jsonDecode(utf8.decode(base64Decode(privateKeyBase64)))
            as Map<String, Object?>;
    final keyPairData = EcKeyPairData(
      d: base64Decode(decodedMap['d']! as String),
      x: base64Decode(decodedMap['x']! as String),
      y: base64Decode(decodedMap['y']! as String),
      type: KeyPairType.p256,
    );

    final signature = await _ecdsa.sign(
      utf8.encode(challenge),
      keyPair: keyPairData,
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

  List<int> _padTo32Bytes(List<int> raw) {
    if (raw.length == 32) {
      return raw;
    }
    if (raw.length > 32) {
      return raw.sublist(raw.length - 32);
    }
    return <int>[...List<int>.filled(32 - raw.length, 0), ...raw];
  }
}

final biometricAuthGatewayProvider = Provider<BiometricAuthGateway>((ref) {
  return DefaultBiometricAuthGateway();
});
