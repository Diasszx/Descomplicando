import 'package:flutter/material.dart';
import '../../../../core/theme/app_theme.dart';

class ProgressTab extends StatelessWidget {
  const ProgressTab({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final fonoTheme = context.fonoTheme;

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          'Seu progresso',
          style: theme.textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w800,
            color: colorScheme.onSurface,
            letterSpacing: -0.3,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          'Acompanhe sua evolução e conquistas terapêuticas.',
          style: theme.textTheme.bodyMedium?.copyWith(
            color: colorScheme.onSurfaceVariant,
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              children: [
                Container(
                  width: 60,
                  height: 60,
                  decoration: BoxDecoration(
                    color: fonoTheme.highlightSubtle,
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: Icon(
                    Icons.emoji_events_rounded,
                    size: 32,
                    color: fonoTheme.statusEasy,
                  ),
                ),
                const SizedBox(height: 16),
                Text(
                  'Nenhuma prática concluída ainda',
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: colorScheme.onSurface,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 8),
                Text(
                  'Suas metas diárias, sequência de treinos e estrelas conquistadas aparecerão aqui conforme você praticar.',
                  style: theme.textTheme.bodyMedium?.copyWith(
                    color: colorScheme.onSurfaceVariant,
                  ),
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
