import 'package:flutter/material.dart';
import '../../../../core/api/generated/api.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/fono_energy_banner.dart';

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
    final fonoTheme = context.fonoTheme;
    final firstName = user.name.trim().split(RegExp(r'\s+')).first;
    final modeLabel = user.role == AuthSessionResponseDtoUserRole.paciente
        ? 'Modo Paciente'
        : 'Modo Autônomo';

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        FonoEnergyBanner(
          badgeLabel: modeLabel,
          title: 'Olá, $firstName!',
          subtitle: '$modeLabel • Pronto para praticar hoje?',
        ),
        const SizedBox(height: 20),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              children: [
                Container(
                  width: 60,
                  height: 60,
                  decoration: BoxDecoration(
                    color: fonoTheme.brandLightSubtle,
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: Icon(
                    Icons.extension_rounded,
                    size: 32,
                    color: colorScheme.primary,
                  ),
                ),
                const SizedBox(height: 16),
                Text(
                  'Seus jogos terapêuticos estão chegando',
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: colorScheme.onSurface,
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
