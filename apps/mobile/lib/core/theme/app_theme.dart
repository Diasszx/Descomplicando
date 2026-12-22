import 'package:flutter/material.dart';

/// Tokens semânticos oficiais da FonoGames (Design System v5.0.0).
/// Espelha `.agents/skills/fono-ui-design-system/SKILL.md`,
/// `apps/web/src/index.css` e `packages/shared/src/theme/design-tokens.ts`.
///
/// REGRA DE OURO: nunca espalhar `Color(0xFF...)` diretamente nos widgets de feature.
/// Consuma sempre `Theme.of(context).colorScheme` ou `context.fonoTheme`.
abstract final class FonoColors {
  // Base & Superfícies
  static const Color background = Color(0xFFEDF3FA); // Azul-Gelo Neutro
  static const Color card = Color(0xFFFFFFFF); // Branco Puro
  static const Color secondarySurface = Color(0xFFEDF2F7);
  static const Color foreground = Color(0xFF2D3F54); // Azul Ardósia Escuro
  static const Color mutedForeground = Color(0xFF5E7187); // Ardósia Suave
  static const Color border = Color(0xFFD5E0EC); // Mineral Frio

  // Marca Principal & Claro
  static const Color primary = Color(0xFF004C94); // Azul Principal
  static const Color primaryHover = Color(0xFF003970); // Azul Escuro (Hover / Borda 3D)
  static const Color primaryForeground = Color(0xFFFFFFFF);
  static const Color brandLight = Color(0xFF3C93FA); // Azul Claro
  static const Color brandLightHover = Color(0xFF1F7EF2);
  static const Color brandLightSubtle = Color(0xFFE6F1FE);

  // Destaque Energético
  static const Color highlight = Color(0xFF45F55E); // Verde Destaque
  static const Color highlightHover = Color(0xFF16E934);
  static const Color highlightSubtle = Color(0xFFDEFEE3);
  static const Color highlightForeground = Color(0xFF2D3F54);

  // Shell Escuro (Topbar / Sidebar)
  static const Color surfaceDark = Color(0xFF2D3F54);
  static const Color topbarForeground = Color(0xFFF7F9FC);
  static const Color topbarMuted = Color(0xFFB3C1D1);
  static const Color topbarBorder = Color(0xFF3A4F69);

  // Status & Feedback
  static const Color statusEasy = Color(0xFF1CB533);
  static const Color statusMedium = Color(0xFFE7AB08);
  static const Color statusHard = Color(0xFFEF4444);
  static const Color destructive = Color(0xFFEF4444);
  static const Color errorSubtle = Color(0xFFFEE2E2);
  static const Color errorForeground = Color(0xFF7F1D1D);

  // Temas lúdicos de GameCard
  static const Color gameRose = Color(0xFFF43F5E);
  static const Color gameRoseSubtle = Color(0xFFFFF0F2);
  static const Color gameEmerald = Color(0xFF1CCF7B);
  static const Color gameEmeraldSubtle = Color(0xFFEEFCF5);
  static const Color gamePurple = Color(0xFF7C3AED);
  static const Color gamePurpleSubtle = Color(0xFFF5F0FD);
  static const Color gameBlue = Color(0xFF3B82F6);
  static const Color gameBlueSubtle = Color(0xFFEFF5FE);
  static const Color gameAmber = Color(0xFFF59E0B);
  static const Color gameAmberSubtle = Color(0xFFFEFAF0);
}

@immutable
class FonoThemeExtension extends ThemeExtension<FonoThemeExtension> {
  const FonoThemeExtension({
    required this.primaryHover,
    required this.highlight,
    required this.highlightHover,
    required this.highlightSubtle,
    required this.highlightForeground,
    required this.brandLight,
    required this.brandLightSubtle,
    required this.topbarBg,
    required this.topbarForeground,
    required this.topbarMuted,
    required this.topbarBorder,
    required this.statusEasy,
    required this.statusMedium,
    required this.statusHard,
    required this.gameRose,
    required this.gameRoseSubtle,
    required this.gameEmerald,
    required this.gameEmeraldSubtle,
    required this.gamePurple,
    required this.gamePurpleSubtle,
    required this.gameBlue,
    required this.gameBlueSubtle,
    required this.gameAmber,
    required this.gameAmberSubtle,
  });

  final Color primaryHover;
  final Color highlight;
  final Color highlightHover;
  final Color highlightSubtle;
  final Color highlightForeground;
  final Color brandLight;
  final Color brandLightSubtle;
  final Color topbarBg;
  final Color topbarForeground;
  final Color topbarMuted;
  final Color topbarBorder;
  final Color statusEasy;
  final Color statusMedium;
  final Color statusHard;
  final Color gameRose;
  final Color gameRoseSubtle;
  final Color gameEmerald;
  final Color gameEmeraldSubtle;
  final Color gamePurple;
  final Color gamePurpleSubtle;
  final Color gameBlue;
  final Color gameBlueSubtle;
  final Color gameAmber;
  final Color gameAmberSubtle;

  static const FonoThemeExtension light = FonoThemeExtension(
    primaryHover: FonoColors.primaryHover,
    highlight: FonoColors.highlight,
    highlightHover: FonoColors.highlightHover,
    highlightSubtle: FonoColors.highlightSubtle,
    highlightForeground: FonoColors.highlightForeground,
    brandLight: FonoColors.brandLight,
    brandLightSubtle: FonoColors.brandLightSubtle,
    topbarBg: FonoColors.surfaceDark,
    topbarForeground: FonoColors.topbarForeground,
    topbarMuted: FonoColors.topbarMuted,
    topbarBorder: FonoColors.topbarBorder,
    statusEasy: FonoColors.statusEasy,
    statusMedium: FonoColors.statusMedium,
    statusHard: FonoColors.statusHard,
    gameRose: FonoColors.gameRose,
    gameRoseSubtle: FonoColors.gameRoseSubtle,
    gameEmerald: FonoColors.gameEmerald,
    gameEmeraldSubtle: FonoColors.gameEmeraldSubtle,
    gamePurple: FonoColors.gamePurple,
    gamePurpleSubtle: FonoColors.gamePurpleSubtle,
    gameBlue: FonoColors.gameBlue,
    gameBlueSubtle: FonoColors.gameBlueSubtle,
    gameAmber: FonoColors.gameAmber,
    gameAmberSubtle: FonoColors.gameAmberSubtle,
  );

  @override
  FonoThemeExtension copyWith({
    Color? primaryHover,
    Color? highlight,
    Color? highlightHover,
    Color? highlightSubtle,
    Color? highlightForeground,
    Color? brandLight,
    Color? brandLightSubtle,
    Color? topbarBg,
    Color? topbarForeground,
    Color? topbarMuted,
    Color? topbarBorder,
    Color? statusEasy,
    Color? statusMedium,
    Color? statusHard,
    Color? gameRose,
    Color? gameRoseSubtle,
    Color? gameEmerald,
    Color? gameEmeraldSubtle,
    Color? gamePurple,
    Color? gamePurpleSubtle,
    Color? gameBlue,
    Color? gameBlueSubtle,
    Color? gameAmber,
    Color? gameAmberSubtle,
  }) {
    return FonoThemeExtension(
      primaryHover: primaryHover ?? this.primaryHover,
      highlight: highlight ?? this.highlight,
      highlightHover: highlightHover ?? this.highlightHover,
      highlightSubtle: highlightSubtle ?? this.highlightSubtle,
      highlightForeground: highlightForeground ?? this.highlightForeground,
      brandLight: brandLight ?? this.brandLight,
      brandLightSubtle: brandLightSubtle ?? this.brandLightSubtle,
      topbarBg: topbarBg ?? this.topbarBg,
      topbarForeground: topbarForeground ?? this.topbarForeground,
      topbarMuted: topbarMuted ?? this.topbarMuted,
      topbarBorder: topbarBorder ?? this.topbarBorder,
      statusEasy: statusEasy ?? this.statusEasy,
      statusMedium: statusMedium ?? this.statusMedium,
      statusHard: statusHard ?? this.statusHard,
      gameRose: gameRose ?? this.gameRose,
      gameRoseSubtle: gameRoseSubtle ?? this.gameRoseSubtle,
      gameEmerald: gameEmerald ?? this.gameEmerald,
      gameEmeraldSubtle: gameEmeraldSubtle ?? this.gameEmeraldSubtle,
      gamePurple: gamePurple ?? this.gamePurple,
      gamePurpleSubtle: gamePurpleSubtle ?? this.gamePurpleSubtle,
      gameBlue: gameBlue ?? this.gameBlue,
      gameBlueSubtle: gameBlueSubtle ?? this.gameBlueSubtle,
      gameAmber: gameAmber ?? this.gameAmber,
      gameAmberSubtle: gameAmberSubtle ?? this.gameAmberSubtle,
    );
  }

  @override
  FonoThemeExtension lerp(ThemeExtension<FonoThemeExtension>? other, double t) {
    if (other is! FonoThemeExtension) return this;
    return FonoThemeExtension(
      primaryHover: Color.lerp(primaryHover, other.primaryHover, t)!,
      highlight: Color.lerp(highlight, other.highlight, t)!,
      highlightHover: Color.lerp(highlightHover, other.highlightHover, t)!,
      highlightSubtle: Color.lerp(highlightSubtle, other.highlightSubtle, t)!,
      highlightForeground:
          Color.lerp(highlightForeground, other.highlightForeground, t)!,
      brandLight: Color.lerp(brandLight, other.brandLight, t)!,
      brandLightSubtle: Color.lerp(brandLightSubtle, other.brandLightSubtle, t)!,
      topbarBg: Color.lerp(topbarBg, other.topbarBg, t)!,
      topbarForeground: Color.lerp(topbarForeground, other.topbarForeground, t)!,
      topbarMuted: Color.lerp(topbarMuted, other.topbarMuted, t)!,
      topbarBorder: Color.lerp(topbarBorder, other.topbarBorder, t)!,
      statusEasy: Color.lerp(statusEasy, other.statusEasy, t)!,
      statusMedium: Color.lerp(statusMedium, other.statusMedium, t)!,
      statusHard: Color.lerp(statusHard, other.statusHard, t)!,
      gameRose: Color.lerp(gameRose, other.gameRose, t)!,
      gameRoseSubtle: Color.lerp(gameRoseSubtle, other.gameRoseSubtle, t)!,
      gameEmerald: Color.lerp(gameEmerald, other.gameEmerald, t)!,
      gameEmeraldSubtle: Color.lerp(gameEmeraldSubtle, other.gameEmeraldSubtle, t)!,
      gamePurple: Color.lerp(gamePurple, other.gamePurple, t)!,
      gamePurpleSubtle: Color.lerp(gamePurpleSubtle, other.gamePurpleSubtle, t)!,
      gameBlue: Color.lerp(gameBlue, other.gameBlue, t)!,
      gameBlueSubtle: Color.lerp(gameBlueSubtle, other.gameBlueSubtle, t)!,
      gameAmber: Color.lerp(gameAmber, other.gameAmber, t)!,
      gameAmberSubtle: Color.lerp(gameAmberSubtle, other.gameAmberSubtle, t)!,
    );
  }
}

extension FonoThemeContext on BuildContext {
  FonoThemeExtension get fonoTheme =>
      Theme.of(this).extension<FonoThemeExtension>() ?? FonoThemeExtension.light;
}

abstract final class FonoTheme {
  static ThemeData light() {
    const colorScheme = ColorScheme.light(
      primary: FonoColors.primary,
      onPrimary: FonoColors.primaryForeground,
      primaryContainer: FonoColors.brandLightSubtle,
      onPrimaryContainer: FonoColors.primary,
      secondary: FonoColors.brandLight,
      onSecondary: FonoColors.primaryForeground,
      secondaryContainer: FonoColors.secondarySurface,
      onSecondaryContainer: FonoColors.foreground,
      tertiary: FonoColors.highlight,
      onTertiary: FonoColors.highlightForeground,
      surface: FonoColors.background,
      onSurface: FonoColors.foreground,
      surfaceContainerLowest: FonoColors.card,
      surfaceContainerLow: FonoColors.card,
      surfaceContainer: FonoColors.secondarySurface,
      outline: FonoColors.border,
      outlineVariant: FonoColors.border,
      onSurfaceVariant: FonoColors.mutedForeground,
      error: FonoColors.destructive,
      onError: FonoColors.primaryForeground,
      errorContainer: FonoColors.errorSubtle,
      onErrorContainer: FonoColors.errorForeground,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: FonoColors.background,
      extensions: const <ThemeExtension<dynamic>>[
        FonoThemeExtension.light,
      ],
      appBarTheme: const AppBarTheme(
        backgroundColor: FonoColors.surfaceDark,
        foregroundColor: FonoColors.topbarForeground,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleTextStyle: TextStyle(
          color: FonoColors.topbarForeground,
          fontSize: 18,
          fontWeight: FontWeight.w800,
          letterSpacing: -0.3,
        ),
        iconTheme: IconThemeData(color: FonoColors.topbarForeground),
      ),
      cardTheme: CardThemeData(
        color: FonoColors.card,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(24),
          side: const BorderSide(color: FonoColors.border),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: FonoColors.card,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        height: 72,
        indicatorColor: FonoColors.brandLightSubtle,
        indicatorShape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
        ),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return const IconThemeData(color: FonoColors.primary, size: 24);
          }
          return const IconThemeData(color: FonoColors.mutedForeground, size: 24);
        }),
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return const TextStyle(
              color: FonoColors.primary,
              fontSize: 12,
              fontWeight: FontWeight.w700,
            );
          }
          return const TextStyle(
            color: FonoColors.mutedForeground,
            fontSize: 12,
            fontWeight: FontWeight.w500,
          );
        }),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: FonoColors.card,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        labelStyle: const TextStyle(
          color: FonoColors.mutedForeground,
          fontWeight: FontWeight.w500,
        ),
        hintStyle: const TextStyle(color: FonoColors.mutedForeground),
        prefixIconColor: FonoColors.mutedForeground,
        suffixIconColor: FonoColors.mutedForeground,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: FonoColors.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: FonoColors.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: FonoColors.brandLight, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: FonoColors.destructive),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: FonoColors.destructive, width: 2),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: FonoColors.primary,
          foregroundColor: FonoColors.primaryForeground,
          disabledBackgroundColor: FonoColors.border,
          disabledForegroundColor: FonoColors.mutedForeground,
          elevation: 0,
          minimumSize: const Size(48, 50),
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
          textStyle: const TextStyle(
            fontSize: 15,
            fontWeight: FontWeight.w700,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: FonoColors.foreground,
          backgroundColor: FonoColors.card,
          minimumSize: const Size(48, 48),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
          side: const BorderSide(color: FonoColors.border),
          textStyle: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w600,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: FonoColors.primary,
          minimumSize: const Size(48, 48),
          textStyle: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w600,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: FonoColors.brandLightSubtle,
        labelStyle: const TextStyle(
          color: FonoColors.primary,
          fontSize: 12,
          fontWeight: FontWeight.w700,
        ),
        side: const BorderSide(color: FonoColors.border),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(999),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: FonoColors.surfaceDark,
        contentTextStyle: const TextStyle(
          color: FonoColors.topbarForeground,
          fontSize: 14,
          fontWeight: FontWeight.w500,
        ),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
        ),
      ),
    );
  }
}
