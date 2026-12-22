import 'package:flutter/material.dart';
import '../../../../core/api/generated/api.dart';
import '../../../../core/theme/app_theme.dart';

const Map<int, String> _kWeekdayShortLabels = {
  1: 'Seg',
  2: 'Ter',
  3: 'Qua',
  4: 'Qui',
  5: 'Sex',
  6: 'Sáb',
  7: 'Dom',
};

class WeeklyGoalCard extends StatelessWidget {
  const WeeklyGoalCard({
    super.key,
    required this.progress,
  });

  final WeeklyGoalProgressDto progress;

  @override
  Widget build(BuildContext context) {
    if (!progress.isEnabled || progress.targetDaysPerWeek <= 0) {
      return const SizedBox.shrink();
    }

    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final fonoTheme = context.fonoTheme;

    final ratio = (progress.completedDaysThisWeek / progress.targetDaysPerWeek)
        .clamp(0.0, 1.0);
    final isCompleted = progress.isGoalMetThisWeek;
    final daysSummary = progress.daysOfWeek
        .map((day) => _kWeekdayShortLabels[day])
        .whereType<String>()
        .join(', ');

    final statusTitle = isCompleted
        ? 'Meta da semana concluída!'
        : progress.completedDaysThisWeek == 0
            ? 'Vamos começar a meta da semana!'
            : progress.remainingDaysThisWeek == 1
                ? 'Falta só 1 dia para concluir!'
                : 'Faltam ${progress.remainingDaysThisWeek} dias na semana';

    return Semantics(
      container: true,
      label:
          'Meta semanal: ${progress.completedDaysThisWeek} de ${progress.targetDaysPerWeek} dias concluídos. $statusTitle',
      child: Card(
        color: isCompleted ? fonoTheme.highlightSubtle : colorScheme.surface,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: isCompleted
                          ? fonoTheme.highlight
                          : fonoTheme.brandLightSubtle,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    alignment: Alignment.center,
                    child: Icon(
                      isCompleted
                          ? Icons.emoji_events_rounded
                          : Icons.notifications_active_rounded,
                      color: isCompleted
                          ? fonoTheme.highlightForeground
                          : colorScheme.primary,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Meta da Semana',
                          style: theme.textTheme.labelMedium?.copyWith(
                            color: colorScheme.primary,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          statusTitle,
                          style: theme.textTheme.titleSmall?.copyWith(
                            color: colorScheme.onSurface,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: colorScheme.primary,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      '${progress.completedDaysThisWeek}/${progress.targetDaysPerWeek}',
                      style: theme.textTheme.labelMedium?.copyWith(
                        color: colorScheme.onPrimary,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              ClipRRect(
                borderRadius: BorderRadius.circular(999),
                child: LinearProgressIndicator(
                  value: ratio,
                  minHeight: 10,
                  backgroundColor: colorScheme.surfaceContainerHighest,
                  valueColor: AlwaysStoppedAnimation<Color>(
                    isCompleted ? fonoTheme.statusEasy : fonoTheme.brandLight,
                  ),
                ),
              ),
              const SizedBox(height: 10),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      progress.reminderTime != null
                          ? 'Lembretes: $daysSummary às ${progress.reminderTime}'
                          : 'Dias: $daysSummary',
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: colorScheme.onSurfaceVariant,
                        fontWeight: FontWeight.w600,
                      ),
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  if (progress.completedToday) ...[
                    const SizedBox(width: 8),
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.check_circle_rounded,
                          size: 16,
                          color: fonoTheme.statusEasy,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          'Hoje feito',
                          style: theme.textTheme.labelSmall?.copyWith(
                            color: fonoTheme.statusEasy,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
