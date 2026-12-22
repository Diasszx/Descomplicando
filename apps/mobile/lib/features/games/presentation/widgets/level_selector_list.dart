import 'package:flutter/material.dart';
import '../../../../core/api/generated/api.dart';
import '../../../../core/theme/app_theme.dart';

class LevelSelectorList extends StatelessWidget {
  const LevelSelectorList({
    super.key,
    required this.levels,
    required this.onSelectLevel,
  });

  final List<GameDetailResponseDtoLevelsItem> levels;
  final void Function(GameDetailResponseDtoLevelsItem level) onSelectLevel;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final fonoTheme = context.fonoTheme;

    return Column(
      children: [
        for (var i = 0; i < levels.length; i++) ...[
          _LevelCard(
            level: levels[i],
            theme: theme,
            colorScheme: colorScheme,
            fonoTheme: fonoTheme,
            onTap: levels[i].isUnlocked ? () => onSelectLevel(levels[i]) : null,
          ),
          if (i < levels.length - 1) const SizedBox(height: 12),
        ],
      ],
    );
  }
}

class _LevelCard extends StatelessWidget {
  const _LevelCard({
    required this.level,
    required this.theme,
    required this.colorScheme,
    required this.fonoTheme,
    required this.onTap,
  });

  final GameDetailResponseDtoLevelsItem level;
  final ThemeData theme;
  final ColorScheme colorScheme;
  final FonoThemeExtension fonoTheme;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final isLocked = !level.isUnlocked;
    final statusLabel = isLocked
        ? 'Bloqueado. Conclua o nível anterior para liberar.'
        : level.isCompleted
            ? 'Concluído'
            : 'Disponível para jogar';

    return Semantics(
      button: !isLocked,
      enabled: !isLocked,
      label:
          'Nível ${level.levelNumber}: ${level.title}, ${level.difficultyLabel}. $statusLabel',
      child: Opacity(
        opacity: isLocked ? 0.65 : 1.0,
        child: Card(
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: onTap,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(
                      color: isLocked
                          ? colorScheme.surfaceContainerHighest
                          : level.isCompleted
                              ? fonoTheme.highlightSubtle
                              : fonoTheme.brandLightSubtle,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    alignment: Alignment.center,
                    child: Icon(
                      isLocked
                          ? Icons.lock_outline_rounded
                          : level.isCompleted
                              ? Icons.check_circle_rounded
                              : Icons.play_circle_fill_rounded,
                      color: isLocked
                          ? colorScheme.onSurfaceVariant
                          : level.isCompleted
                              ? fonoTheme.statusEasy
                              : colorScheme.primary,
                      size: 26,
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Text(
                              'Nível ${level.levelNumber}',
                              style: theme.textTheme.labelMedium?.copyWith(
                                fontWeight: FontWeight.w700,
                                color: colorScheme.primary,
                              ),
                            ),
                            const SizedBox(width: 8),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 2,
                              ),
                              decoration: BoxDecoration(
                                color: colorScheme.surfaceContainerHighest,
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Text(
                                level.difficultyLabel,
                                style: theme.textTheme.labelSmall?.copyWith(
                                  fontWeight: FontWeight.w600,
                                  color: colorScheme.onSurfaceVariant,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(
                          level.title,
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                            color: colorScheme.onSurface,
                          ),
                        ),
                        if (isLocked) ...[
                          const SizedBox(height: 4),
                          Text(
                            'Conclua o nível anterior para desbloquear',
                            style: theme.textTheme.bodySmall?.copyWith(
                              color: colorScheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Icon(
                    isLocked
                        ? Icons.lock_rounded
                        : Icons.chevron_right_rounded,
                    color: colorScheme.onSurfaceVariant,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
