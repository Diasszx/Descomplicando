import 'package:flutter/material.dart';
import '../../../../core/api/generated/api.dart';

class GamesTab extends StatelessWidget {
  const GamesTab({
    super.key,
    required this.user,
  });

  final AuthSessionResponseDtoUser user;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final firstName = user.name.trim().split(RegExp(r'\s+')).first;
    final modeLabel = user.role == AuthSessionResponseDtoUserRole.paciente
        ? 'Modo Paciente'
        : 'Modo Autônomo';

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          'Olá, $firstName!',
          style: theme.textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w700,
            color: colorScheme.onSurface,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          '$modeLabel • Pronto para praticar hoje?',
          style: theme.textTheme.bodyMedium?.copyWith(
            color: colorScheme.onSurfaceVariant,
          ),
        ),
        const SizedBox(height: 24),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              children: [
                Icon(
                  Icons.extension_rounded,
                  size: 48,
                  color: colorScheme.primary,
                ),
                const SizedBox(height: 12),
                Text(
                  'Seus jogos terapêuticos estão chegando',
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 8),
                Text(
                  'Assim que o catálogo mobile for sincronizado, suas atividades liberadas aparecerão aqui para você treinar no celular.',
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
