import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/features/auth/data/biometric_auth_gateway.dart';

void main() {
  test('DefaultBiometricAuthGateway gera chave SPKI Ed25519 (44 bytes) e assina desafio (64 bytes)', () async {
    final gateway = DefaultBiometricAuthGateway();
    final keyPair = await gateway.generateKeyPair();

    final spkiBytes = base64Decode(keyPair.publicKeySpkiBase64);
    expect(spkiBytes.length, 44);
    expect(keyPair.publicKeySpkiBase64.length, 60);

    final signatureBase64 = await gateway.signChallenge(
      challenge: 'challenge-test-123',
      privateKeyBase64: keyPair.privateKeyBase64,
    );
    final sigBytes = base64Decode(signatureBase64);
    expect(sigBytes.length, 64);
  });
}
