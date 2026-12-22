import 'package:flutter/material.dart';

/// Diálogo de confirmação exibido ao sair no meio de uma partida em andamento.
/// Garante que o usuário confirme antes de encerrar a sessão como `ABANDONED`.
Future<bool> showExitGameDialog(BuildContext context) async {
  final result = await showDialog<bool>(
    context: context,
    barrierDismissible: true,
    builder: (dialogContext) {
      final theme = Theme.of(dialogContext);
      final colorScheme = theme.colorScheme;
      return AlertDialog(
        title: const Text('Sair da partida?'),
        content: Text(
          'Seu progresso realizado até agora será salvo no histórico como prática interrompida. Deseja realmente sair?',
          style: theme.textTheme.bodyMedium?.copyWith(
            color: colorScheme.onSurfaceVariant,
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Continuar jogando'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('Sair e salvar'),
          ),
        ],
      );
    },
  );
  return result ?? false;
}
