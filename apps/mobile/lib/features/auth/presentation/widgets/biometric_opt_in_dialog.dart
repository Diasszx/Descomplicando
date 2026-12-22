import 'package:flutter/material.dart';
import '../../../../core/theme/app_theme.dart';

/// Convite opcional exibido após login bem-sucedido no mobile em aparelhos compatíveis.
Future<bool> showBiometricOptInDialog(BuildContext context) async {
  final result = await showDialog<bool>(
    context: context,
    barrierDismissible: true,
    builder: (dialogContext) {
      final theme = Theme.of(dialogContext);
      final colorScheme = theme.colorScheme;
      final fonoTheme = dialogContext.fonoTheme;

      return AlertDialog(
        icon: Container(
          width: 56,
          height: 56,
          decoration: BoxDecoration(
            color: fonoTheme.brandLightSubtle,
            shape: BoxShape.circle,
          ),
          child: Icon(
            Icons.fingerprint_rounded,
            size: 32,
            color: colorScheme.primary,
          ),
        ),
        title: const Text(
          'Ativar acesso rápido com digital?',
          textAlign: TextAlign.center,
        ),
        content: Text(
          'Da próxima vez, você poderá entrar na sua conta FonoGames usando apenas a biometria deste aparelho, com validação segura no servidor.',
          textAlign: TextAlign.center,
          style: theme.textTheme.bodyMedium?.copyWith(
            color: colorScheme.onSurfaceVariant,
          ),
        ),
        actionsAlignment: MainAxisAlignment.spaceBetween,
        actions: [
          TextButton(
            key: const Key('biometric_opt_in_dismiss'),
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Agora não'),
          ),
          FilledButton.icon(
            key: const Key('biometric_opt_in_accept'),
            onPressed: () => Navigator.of(dialogContext).pop(true),
            icon: const Icon(Icons.fingerprint_rounded, size: 18),
            label: const Text('Ativar agora'),
          ),
        ],
      );
    },
  );
  return result ?? false;
}
