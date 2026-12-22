import 'package:flutter/material.dart';
import '../../../../core/theme/app_theme.dart';

class NotificationOptInTile extends StatelessWidget {
  const NotificationOptInTile({
    super.key,
    required this.enabled,
    required this.isBusy,
    required this.onChanged,
  });

  final bool enabled;
  final bool isBusy;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final fonoTheme = context.fonoTheme;

    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
        child: Semantics(
          toggled: enabled,
          label: 'Receber lembretes da meta semanal',
          child: Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: fonoTheme.brandLightSubtle,
                  borderRadius: BorderRadius.circular(12),
                ),
                alignment: Alignment.center,
                child: Icon(
                  enabled
                      ? Icons.notifications_active_rounded
                      : Icons.notifications_off_rounded,
                  color: colorScheme.primary,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Lembretes da meta semanal',
                      style: theme.textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: colorScheme.onSurface,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      enabled
                          ? 'Ativado para os dias definidos pelo seu fonoaudiólogo.'
                          : 'Desativado neste aplicativo. A meta do fonoaudiólogo permanece ativa.',
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: colorScheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              ConstrainedBox(
                constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
                child: Center(
                  child: Switch(
                    value: enabled,
                    onChanged: isBusy ? null : onChanged,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
