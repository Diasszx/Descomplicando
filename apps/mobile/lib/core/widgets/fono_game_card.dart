import 'package:flutter/material.dart';
import '../api/generated/api.dart';
import '../config/media_url.dart';
import '../theme/app_theme.dart';

/// Card temático de jogo espelhando o `GameCard` oficial do Design System FonoGames.
/// Zero cores hexadecimais hardcoded: consome exclusivamente [Theme.of] e [FonoThemeExtension].
class FonoGameCard extends StatelessWidget {
  const FonoGameCard({
    super.key,
    required this.game,
    required this.onTap,
  });

  final GameCatalogResponseDtoItemsItem game;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final fonoTheme = context.fonoTheme;
    final (accentColor, subtleColor) = _resolveThemeColors(fonoTheme, game.theme);
    final levelsLabel = game.levelsCount == 1
        ? '1 Nível'
        : '${game.levelsCount} Níveis';

    String? resolvedCoverUrl;
    final coverPath = game.coverImagePath;
    if (coverPath != null && coverPath.trim().isNotEmpty) {
      try {
        resolvedCoverUrl = resolveGameMediaUrl(coverPath);
      } catch (_) {
        resolvedCoverUrl = null;
      }
    }

    return Semantics(
      button: true,
      label: 'Abrir jogo ${game.name}, ${game.categoryLabel}, $levelsLabel',
      child: Card(
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                height: 148,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      accentColor,
                      accentColor.withValues(alpha: 0.78),
                    ],
                  ),
                ),
                child: resolvedCoverUrl != null
                    ? Image.network(
                        resolvedCoverUrl,
                        fit: BoxFit.cover,
                        semanticLabel: 'Capa do jogo ${game.name}',
                        errorBuilder: (_, _, _) => _FallbackCoverBadge(
                          initial: game.name.isNotEmpty
                              ? game.name.characters.first.toUpperCase()
                              : 'F',
                          subtleColor: subtleColor,
                          accentColor: accentColor,
                        ),
                      )
                    : _FallbackCoverBadge(
                        initial: game.name.isNotEmpty
                            ? game.name.characters.first.toUpperCase()
                            : 'F',
                        subtleColor: subtleColor,
                        accentColor: accentColor,
                      ),
              ),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      game.categoryLabel.toUpperCase(),
                      style: theme.textTheme.labelSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.8,
                        color: colorScheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      game.name,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: colorScheme.onSurface,
                      ),
                    ),
                    if (game.description != null &&
                        game.description!.trim().isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Text(
                        game.description!.trim(),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.bodySmall?.copyWith(
                          color: colorScheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                    const SizedBox(height: 14),
                    Divider(
                      height: 1,
                      color: colorScheme.outline.withValues(alpha: 0.6),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 6,
                          ),
                          decoration: BoxDecoration(
                            color: subtleColor,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            levelsLabel,
                            style: theme.textTheme.labelMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: colorScheme.onSurface,
                            ),
                          ),
                        ),
                        const Spacer(),
                        Container(
                          width: 48,
                          height: 48,
                          decoration: BoxDecoration(
                            color: colorScheme.primary,
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            Icons.play_arrow_rounded,
                            color: colorScheme.onPrimary,
                            size: 26,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  (Color, Color) _resolveThemeColors(
    FonoThemeExtension fonoTheme,
    GameCatalogResponseDtoItemsItemTheme themeVariant,
  ) {
    return switch (themeVariant) {
      GameCatalogResponseDtoItemsItemTheme.rose => (
          fonoTheme.gameRose,
          fonoTheme.gameRoseSubtle,
        ),
      GameCatalogResponseDtoItemsItemTheme.emerald => (
          fonoTheme.gameEmerald,
          fonoTheme.gameEmeraldSubtle,
        ),
      GameCatalogResponseDtoItemsItemTheme.purple => (
          fonoTheme.gamePurple,
          fonoTheme.gamePurpleSubtle,
        ),
      GameCatalogResponseDtoItemsItemTheme.blue => (
          fonoTheme.gameBlue,
          fonoTheme.gameBlueSubtle,
        ),
      GameCatalogResponseDtoItemsItemTheme.amber => (
          fonoTheme.gameAmber,
          fonoTheme.gameAmberSubtle,
        ),
    };
  }
}

class _FallbackCoverBadge extends StatelessWidget {
  const _FallbackCoverBadge({
    required this.initial,
    required this.subtleColor,
    required this.accentColor,
  });

  final String initial;
  final Color subtleColor;
  final Color accentColor;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Container(
        width: 64,
        height: 64,
        decoration: BoxDecoration(
          color: subtleColor.withValues(alpha: 0.9),
          shape: BoxShape.circle,
        ),
        alignment: Alignment.center,
        child: Text(
          initial,
          style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                fontWeight: FontWeight.w800,
                color: accentColor,
              ),
        ),
      ),
    );
  }
}
