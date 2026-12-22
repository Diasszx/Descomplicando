import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/api/generated/api.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/fono_energy_banner.dart';
import '../../../../core/widgets/fono_game_card.dart';
import '../../../games/application/games_providers.dart';
import '../../../games/domain/game_error_mapper.dart';
import '../../../notifications/application/weekly_goal_controller.dart';
import '../../../notifications/presentation/widgets/weekly_goal_card.dart';

class GamesTab extends ConsumerWidget {
  const GamesTab({
    super.key,
    required this.user,
  });

  final AuthSessionResponseDtoUser user;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final fonoTheme = context.fonoTheme;
    final firstName = user.name.trim().split(RegExp(r'\s+')).first;
    final isPaciente = user.role == AuthSessionResponseDtoUserRole.paciente;
    final modeLabel = isPaciente ? 'Modo Paciente' : 'Modo Autônomo';
    final catalogAsync = ref.watch(gamesCatalogProvider);
    final weeklyGoalAsync = isPaciente
        ? ref.watch(weeklyGoalControllerProvider)
        : const AsyncData<WeeklyGoalProgressDto?>(null);

    return RefreshIndicator(
      onRefresh: () async {
        ref.invalidate(gamesCatalogProvider);
        if (isPaciente) {
          await ref.read(weeklyGoalControllerProvider.notifier).refresh();
        }
        await ref.read(gamesCatalogProvider.future);
      },
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(20),
        children: [
          FonoEnergyBanner(
            badgeLabel: modeLabel,
            title: 'Olá, $firstName!',
            subtitle: isPaciente
                ? 'Atividades liberadas no seu plano terapêutico.'
                : 'Escolha uma atividade para praticar hoje.',
          ),
          if (isPaciente)
            weeklyGoalAsync.maybeWhen(
              data: (progress) {
                if (progress == null || !progress.isEnabled) {
                  return const SizedBox.shrink();
                }
                return Padding(
                  padding: const EdgeInsets.only(top: 16),
                  child: WeeklyGoalCard(progress: progress),
                );
              },
              orElse: () => const SizedBox.shrink(),
            ),
          const SizedBox(height: 20),
          Text(
            isPaciente ? 'Jogos Liberados' : 'Catálogo de Jogos',
            style: theme.textTheme.titleLarge?.copyWith(
              fontWeight: FontWeight.w800,
              color: colorScheme.onSurface,
              letterSpacing: -0.2,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            isPaciente
                ? 'Complete os exercícios indicados pelo seu fonoaudiólogo.'
                : 'Pratique no seu ritmo e acompanhe sua evolução.',
            style: theme.textTheme.bodyMedium?.copyWith(
              color: colorScheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 16),
          catalogAsync.when(
            loading: () => const _GamesCatalogSkeleton(),
            error: (error, _) {
              final info = GameErrorMapper.map(error);
              return _GamesErrorCard(
                message: info.message,
                onRetry: () => ref.invalidate(gamesCatalogProvider),
              );
            },
            data: (games) {
              if (games.isEmpty) {
                return _GamesEmptyCard(
                  isPaciente: isPaciente,
                  fonoTheme: fonoTheme,
                  onRefresh: () => ref.invalidate(gamesCatalogProvider),
                );
              }

              return Column(
                children: [
                  for (var i = 0; i < games.length; i++) ...[
                    FonoGameCard(
                      game: games[i],
                      onTap: () async {
                        await context.push('/games/${games[i].slug}');
                        if (isPaciente) {
                          await ref
                              .read(weeklyGoalControllerProvider.notifier)
                              .refresh();
                        }
                      },
                    ),
                    if (i < games.length - 1) const SizedBox(height: 16),
                  ],
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}

class _GamesCatalogSkeleton extends StatelessWidget {
  const _GamesCatalogSkeleton();

  @override
  Widget build(BuildContext context) {
    final surfaceVariant = Theme.of(context).colorScheme.surfaceContainerHighest;
    return Semantics(
      label: 'Carregando jogos disponíveis',
      child: Column(
        children: List.generate(
          2,
          (index) => Padding(
            padding: EdgeInsets.only(bottom: index == 0 ? 16 : 0),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      height: 120,
                      decoration: BoxDecoration(
                        color: surfaceVariant,
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Container(
                      height: 14,
                      width: 110,
                      decoration: BoxDecoration(
                        color: surfaceVariant,
                        borderRadius: BorderRadius.circular(6),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Container(
                      height: 20,
                      width: 210,
                      decoration: BoxDecoration(
                        color: surfaceVariant,
                        borderRadius: BorderRadius.circular(6),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _GamesEmptyCard extends StatelessWidget {
  const _GamesEmptyCard({
    required this.isPaciente,
    required this.fonoTheme,
    required this.onRefresh,
  });

  final bool isPaciente;
  final FonoThemeExtension fonoTheme;
  final VoidCallback onRefresh;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    return Card(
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
                Icons.sports_esports_outlined,
                size: 32,
                color: colorScheme.primary,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              isPaciente
                  ? 'Nenhum jogo liberado no momento'
                  : 'Nenhum jogo disponível no momento',
              style: theme.textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w700,
                color: colorScheme.onSurface,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              isPaciente
                  ? 'Seu fonoaudiólogo ainda não liberou jogos no seu plano terapêutico ativo. Assim que um jogo for prescrito, ele aparecerá aqui.'
                  : 'Ainda não há jogos ativos cadastrados na plataforma.',
              style: theme.textTheme.bodyMedium?.copyWith(
                color: colorScheme.onSurfaceVariant,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            OutlinedButton.icon(
              onPressed: onRefresh,
              icon: const Icon(Icons.refresh_rounded),
              label: const Text('Atualizar'),
            ),
          ],
        ),
      ),
    );
  }
}

class _GamesErrorCard extends StatelessWidget {
  const _GamesErrorCard({
    required this.message,
    required this.onRetry,
  });

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          children: [
            Icon(
              Icons.wifi_off_rounded,
              size: 40,
              color: colorScheme.error,
            ),
            const SizedBox(height: 12),
            Text(
              'Não foi possível carregar seus jogos',
              style: theme.textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w700,
                color: colorScheme.onSurface,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              message,
              style: theme.textTheme.bodyMedium?.copyWith(
                color: colorScheme.onSurfaceVariant,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            FilledButton.icon(
              onPressed: onRetry,
              icon: const Icon(Icons.refresh_rounded),
              label: const Text('Tentar novamente'),
            ),
          ],
        ),
      ),
    );
  }
}
