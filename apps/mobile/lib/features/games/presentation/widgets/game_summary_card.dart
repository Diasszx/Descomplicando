import 'package:flutter/material.dart';
import '../../../../core/api/generated/api.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/fono_gamified_button.dart';

class GameSummaryCard extends StatelessWidget {
  const GameSummaryCard({
    super.key,
    required this.summary,
    required this.onPlayAgain,
    required this.onBackToLevels,
    this.nextLevel,
    this.onNextLevel,
  });

  final GameSessionSummaryDto summary;
  final VoidCallback onPlayAgain;
  final VoidCallback onBackToLevels;
  final GameDetailResponseDtoLevelsItem? nextLevel;
  final VoidCallback? onNextLevel;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final fonoTheme = context.fonoTheme;
    final accuracyText = '${summary.accuracyPercentage.round()}%';
    final durationText = _formatDuration(summary.durationSeconds);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 72,
                  height: 72,
                  decoration: BoxDecoration(
                    color: fonoTheme.highlightSubtle,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.emoji_events_rounded,
                    size: 40,
                    color: fonoTheme.statusEasy,
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Text(
                'Parabéns! Nível concluído!',
                textAlign: TextAlign.center,
                style: theme.textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w800,
                  color: colorScheme.onSurface,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                '${summary.gameName} • Nível ${summary.levelNumber} (${summary.levelTitle})',
                textAlign: TextAlign.center,
                style: theme.textTheme.bodyMedium?.copyWith(
                  color: colorScheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 20),
              Row(
                children: [
                  Expanded(
                    child: _MetricBox(
                      label: 'Taxa de acerto',
                      value: accuracyText,
                      bgColor: fonoTheme.highlightSubtle,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _MetricBox(
                      label: 'Acertos',
                      value: '${summary.correctCount}/${summary.totalAttempts}',
                      bgColor: fonoTheme.brandLightSubtle,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _MetricBox(
                      label: 'Tempo',
                      value: durationText,
                      bgColor: colorScheme.surfaceContainerHighest,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 24),
              if (nextLevel != null && onNextLevel != null) ...[
                FonoGamifiedButton(
                  onPressed: onNextLevel,
                  variant: FonoGamifiedButtonVariant.highlight,
                  semanticLabel: 'Avançar para o próximo nível: ${nextLevel!.title}',
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Flexible(
                        child: Text(
                          'Próximo nível (${nextLevel!.title})',
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      const SizedBox(width: 8),
                      const Icon(Icons.arrow_forward_rounded, size: 20),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
              ],
              FilledButton.tonalIcon(
                onPressed: onPlayAgain,
                icon: const Icon(Icons.replay_rounded),
                label: const Text('Jogar novamente'),
              ),
              const SizedBox(height: 10),
              OutlinedButton.icon(
                onPressed: onBackToLevels,
                icon: const Icon(Icons.list_rounded),
                label: const Text('Voltar aos níveis'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  String _formatDuration(int totalSeconds) {
    final safeSeconds = totalSeconds < 0 ? 0 : totalSeconds;
    final minutes = safeSeconds ~/ 60;
    final seconds = safeSeconds % 60;
    if (minutes == 0) {
      return '${seconds}s';
    }
    return '${minutes}m ${seconds.toString().padLeft(2, '0')}s';
  }
}

class _MetricBox extends StatelessWidget {
  const _MetricBox({
    required this.label,
    required this.value,
    required this.bgColor,
  });

  final String label;
  final String value;
  final Color bgColor;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        children: [
          Text(
            value,
            style: theme.textTheme.titleLarge?.copyWith(
              fontWeight: FontWeight.w800,
              color: colorScheme.onSurface,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            label,
            textAlign: TextAlign.center,
            style: theme.textTheme.labelSmall?.copyWith(
              color: colorScheme.onSurfaceVariant,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}
