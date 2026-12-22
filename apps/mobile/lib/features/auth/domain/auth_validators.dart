/// Validadores de formulário alinhados integralmente a `packages/shared/src/auth/auth.schema.ts`.
abstract final class AuthValidators {
  static const int maxEmailLength = 254;
  static const int minPasswordLength = 8;
  static const int maxPasswordLength = 128;

  static final RegExp _emailRegex = RegExp(
    r'^[^\s@]+@[^\s@]+\.[^\s@]{2,}$',
  );
  static final RegExp _upperCaseRegex = RegExp(r'[A-Z]');
  static final RegExp _lowerCaseRegex = RegExp(r'[a-z]');

  static String normalizeEmail(String raw) => raw.trim().toLowerCase();

  static String? validateEmail(String? raw) {
    final normalized = normalizeEmail(raw ?? '');
    if (normalized.isEmpty ||
        normalized.length > maxEmailLength ||
        !_emailRegex.hasMatch(normalized)) {
      return 'Informe um endereço de e-mail válido.';
    }
    return null;
  }

  static String? validateLoginPassword(String? raw) {
    final value = raw ?? '';
    if (value.isEmpty) {
      return 'Informe sua senha.';
    }
    if (value.length > maxPasswordLength) {
      return 'A senha deve ter no máximo 128 caracteres.';
    }
    return null;
  }

  static String? validateCurrentPassword(String? raw) {
    final value = raw ?? '';
    if (value.isEmpty) {
      return 'Informe a senha temporária atual.';
    }
    if (value.length > maxPasswordLength) {
      return 'A senha deve ter no máximo 128 caracteres.';
    }
    return null;
  }

  static String? validateNewPassword(
    String? raw, {
    String? currentPassword,
  }) {
    final value = raw ?? '';
    if (value.length < minPasswordLength) {
      return 'A senha deve ter pelo menos 8 caracteres.';
    }
    if (value.length > maxPasswordLength) {
      return 'A senha deve ter no máximo 128 caracteres.';
    }
    if (!_upperCaseRegex.hasMatch(value)) {
      return 'A senha deve conter pelo menos uma letra maiúscula.';
    }
    if (!_lowerCaseRegex.hasMatch(value)) {
      return 'A senha deve conter pelo menos uma letra minúscula.';
    }
    if (currentPassword != null &&
        currentPassword.isNotEmpty &&
        value == currentPassword) {
      return 'A nova senha deve ser diferente da senha temporária.';
    }
    return null;
  }

  static String? validateConfirmPassword(
    String? raw, {
    required String newPassword,
  }) {
    final value = raw ?? '';
    if (value.isEmpty) {
      return 'Confirme a nova senha.';
    }
    if (value != newPassword) {
      return 'As senhas não coincidem.';
    }
    return null;
  }

  static bool hasMinLength(String value) => value.length >= minPasswordLength;
  static bool hasUpperCase(String value) => _upperCaseRegex.hasMatch(value);
  static bool hasLowerCase(String value) => _lowerCaseRegex.hasMatch(value);
  static bool isDifferentFromCurrent(String value, String current) =>
      value.isNotEmpty && value != current;
}
