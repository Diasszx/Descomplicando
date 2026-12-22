import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/features/auth/domain/auth_validators.dart';

void main() {
  group('AuthValidators', () {
    test('normaliza e valida e-mail respeitando limite de 254 caracteres', () {
      expect(AuthValidators.normalizeEmail('  PACIENTE@Fono.App '), 'paciente@fono.app');
      expect(AuthValidators.validateEmail('paciente@fono.app'), isNull);
      expect(AuthValidators.validateEmail(''), isNotNull);
      expect(AuthValidators.validateEmail('invalido-sem-arroba'), isNotNull);

      final tooLongEmail = '${'a' * 246}@fono.com';
      expect(tooLongEmail.length, greaterThan(254));
      expect(AuthValidators.validateEmail(tooLongEmail), isNotNull);
    });

    test('valida senha de login entre 1 e 128 caracteres', () {
      expect(AuthValidators.validateLoginPassword(''), isNotNull);
      expect(AuthValidators.validateLoginPassword('1'), isNull);
      expect(AuthValidators.validateLoginPassword('a' * 128), isNull);
      expect(AuthValidators.validateLoginPassword('a' * 129), isNotNull);
    });

    test('valida política completa de nova senha (8..128, maiúscula, minúscula, diferente da atual)', () {
      expect(
        AuthValidators.validateNewPassword('Abc1234', currentPassword: 'Temp1234'),
        contains('8 caracteres'),
      );
      expect(
        AuthValidators.validateNewPassword('abcdefgh', currentPassword: 'Temp1234'),
        contains('maiúscula'),
      );
      expect(
        AuthValidators.validateNewPassword('ABCDEFGH', currentPassword: 'Temp1234'),
        contains('minúscula'),
      );
      expect(
        AuthValidators.validateNewPassword('Temp1234', currentPassword: 'Temp1234'),
        contains('diferente'),
      );
      expect(
        AuthValidators.validateNewPassword('${'A' * 120}${'a' * 9}'),
        contains('128 caracteres'),
      );
      expect(
        AuthValidators.validateNewPassword('NovaSenha123', currentPassword: 'Temp1234'),
        isNull,
      );
    });

    test('valida confirmação de senha', () {
      expect(
        AuthValidators.validateConfirmPassword('', newPassword: 'NovaSenha123'),
        isNotNull,
      );
      expect(
        AuthValidators.validateConfirmPassword('OutraSenha1', newPassword: 'NovaSenha123'),
        contains('não coincidem'),
      );
      expect(
        AuthValidators.validateConfirmPassword('NovaSenha123', newPassword: 'NovaSenha123'),
        isNull,
      );
    });
  });
}
