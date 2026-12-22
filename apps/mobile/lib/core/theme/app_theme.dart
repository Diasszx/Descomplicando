import 'package:flutter/material.dart';

/// Tokens semânticos oficiais da FonoGames.
/// Espelha `.agents/skills/fono-ui-design-system/SKILL.md`.
/// Regra: nunca espalhar `Color(0xFF...)` diretamente nos widgets de feature.
abstract final class FonoColors {
  static const Color background = Color(0xFFFFFFFF);
  static const Color card = Color(0xFFF8FAFC);
  static const Color primary = Color(0xFF335C67);
  static const Color primaryHover = Color(0xFF223E46);
  static const Color foreground = Color(0xFF1D232A);
  static const Color mutedForeground = Color(0xFF64748B);
  static const Color border = Color(0xFFE2E8F0);
  static const Color sidebar = Color(0xFF181D24);
  static const Color sidebarForeground = Color(0xFFF8FAFC);

  // Temas lúdicos de GameCard
  static const Color gameRose = Color(0xFFF43F5E);
  static const Color gameEmerald = Color(0xFF10B981);
  static const Color gamePurple = Color(0xFF8B5CF6);
  static const Color gameBlue = Color(0xFF3B82F6);
  static const Color gameAmber = Color(0xFFF59E0B);
}

abstract final class FonoTheme {
  static ThemeData light() {
    const colorScheme = ColorScheme.light(
      primary: FonoColors.primary,
      onPrimary: Colors.white,
      secondary: FonoColors.primaryHover,
      onSecondary: Colors.white,
      surface: FonoColors.background,
      onSurface: FonoColors.foreground,
      surfaceContainerLowest: FonoColors.background,
      surfaceContainerLow: FonoColors.card,
      outline: FonoColors.border,
      onSurfaceVariant: FonoColors.mutedForeground,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: FonoColors.background,
      cardTheme: CardThemeData(
        color: FonoColors.card,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(24),
          side: const BorderSide(color: FonoColors.border),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: FonoColors.primary,
          foregroundColor: Colors.white,
          minimumSize: const Size(48, 48),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
        ),
      ),
    );
  }
}
