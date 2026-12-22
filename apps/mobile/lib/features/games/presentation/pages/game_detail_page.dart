import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/api/generated/api.dart';
import '../../../../core/theme/app_theme.dart';
import '../../application/games_providers.dart';
import '../../domain/game_error_mapper.dart';
import '../../engines/game_engine_registry.dart';
import '../widgets/level_selector_list.dart';

class GameDetailPage extends ConsumerWidget {
  const GameDetailPage({
    super.key,
    required this.slug,
    this.registry = const GameEngineRegistry(),
  });

  final String slug;
  final GameEngineRegistry registry;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final fonoTheme = context.fonoTheme;
    final detailAsync = ref.watch(gameDetailProvider(slug));

    return Scaffold(
      appBar: AppBar(
        title: Text(
          detailAsync.asData?.value.name ?? 'Detalhes do Jogo',
        ),
      ),
      body: SafeArea(
        child: detailAsync.when(
          loading: () => Center(
            child: Semantics(
              label: 'Carregando detalhes do jogo',
              child: const CircularProgressIndicator(),
            ),
          ),
          error: (error, _) {
            final info = GameErrorMapper.map(error);
            if (info.isAccessRevoked) {
              WidgetsBinding.instance.addPostFrameCallback((_) {
                ref.invalidate(gamesCatalogProvider);
              });
            }
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          info.isAccessRevoked
                              ? Icons.lock_outline_rounded
                              : Icons.error_outline_rounded,
                          size: 44,
                          color: colorScheme.error,
                        ),
                        const SizedBox(height: 12),
                        Text(
                          info.isAccessRevoked
                              ? 'Acesso não liberado'
                              : 'Não foi possível abrir o jogo',
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w800,
                            color: colorScheme.onSurface,
                          ),
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 8),
                        Text(
                          info.message,
                          style: theme.textTheme.bodyMedium?.copyWith(
                            color: colorScheme.onSurfaceVariant,
                          ),
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 20),
                        if (info.isAccessRevoked || info.isNotFound)
                          FilledButton.icon(
                            onPressed: () {
                              ref.invalidate(gamesCatalogProvider);
                              if (context.canPop()) {
                                context.pop();
                              } else {
                                context.go('/shell');
                              }
                            },
                            icon: const Icon(Icons.arrow_back_rounded),
                            label: const Text('Voltar aos jogos'),
                          )
                        else
                          FilledButton.icon(
                            onPressed: () =>
                                ref.invalidate(gameDetailProvider(slug)),
                            icon: const Icon(Icons.refresh_rounded),
                            label: const Text('Tentar novamente'),
                          ),
                      ],
                    ),
                  ),
                ),
              ),
            );
          },
          data: (game) {
            final isSupported = registry.supportsGame(game);
            return RefreshIndicator(
              onRefresh: () async {
                ref.invalidate(gameDetailProvider(slug));
                await ref.read(gameDetailProvider(slug).future);
              },
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(20),
                children: [
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: fonoTheme.brandLightSubtle,
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              game.categoryLabel,
                              style: theme.textTheme.labelMedium?.copyWith(
                                fontWeight: FontWeight.w700,
                                color: colorScheme.primary,
                              ),
                            ),
                          ),
                          const SizedBox(height: 10),
                          Text(
                            game.name,
                            style: theme.textTheme.headlineSmall?.copyWith(
                              fontWeight: FontWeight.w800,
                              color: colorScheme.onSurface,
                            ),
                          ),
                          if (game.description != null &&
                              game.description!.trim().isNotEmpty) ...[
                            const SizedBox(height: 8),
                            Text(
                              game.description!.trim(),
                              style: theme.textTheme.bodyMedium?.copyWith(
                                color: colorScheme.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),
                  if (!isSupported)
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(24),
                        child: Column(
                          children: [
                            Icon(
                              Icons.upcoming_rounded,
                              size: 40,
                              color: colorScheme.primary,
                            ),
                            const SizedBox(height: 12),
                            Text(
                              'Disponível em breve no aplicativo',
                              style: theme.textTheme.titleMedium?.copyWith(
                                fontWeight: FontWeight.w700,
                                color: colorScheme.onSurface,
                              ),
                              textAlign: TextAlign.center,
                            ),
                            const SizedBox(height: 8),
                            Text(
                              'Este jogo ainda não possui versão nativa no celular. Você pode jogá-lo normalmente pela plataforma web.',
                              style: theme.textTheme.bodyMedium?.copyWith(
                                color: colorScheme.onSurfaceVariant,
                              ),
                              textAlign: TextAlign.center,
                            ),
                          ],
                        ),
                      ),
                    )
                  else ...[
                    Text(
                      'Escolha um nível',
                      style: theme.textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: colorScheme.onSurface,
                      ),
                    ),
                    const SizedBox(height: 12),
                    LevelSelectorList(
                      levels: game.levels,
                      onSelectLevel: (level) {
                        context.push(
                          '/games/${game.slug}/play?levelId=${Uri.encodeComponent(level.id)}',
                          extra: GamePlayRouteArgs(game: game, level: level),
                        );
                      },
                    ),
                  ],
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

class GamePlayRouteArgs {
  const GamePlayRouteArgs({
    required this.game,
    required this.level,
  });

  final GameDetailResponseDto game;
  final GameDetailResponseDtoLevelsItem level;
}
