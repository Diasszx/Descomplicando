/**
 * FonoGames Design System — Canonical Design Tokens
 *
 * Fonte única de verdade (Single Source of Truth) para cores semânticas,
 * raios de borda e tipografia entre Web (`apps/web`) e Mobile (`apps/mobile`).
 *
 * REGRA DE OURO: Nenhum componente deve conter valores hexadecimais ou RGB
 * hardcodados. Consuma sempre estes tokens (ou as CSS variables equivalentes no Web).
 */

export type ThemeMode = 'light' | 'dark';

export type GameCategoryTheme = 'rose' | 'emerald' | 'purple' | 'blue' | 'amber';

export interface GameThemeTokens {
  readonly from: string;
  readonly to: string;
  readonly subtle: string;
  readonly foreground: string;
}

export interface ColorPalette {
  readonly background: string;
  readonly foreground: string;
  readonly card: string;
  readonly cardForeground: string;
  readonly popover: string;
  readonly popoverForeground: string;
  readonly border: string;
  readonly input: string;
  readonly ring: string;

  readonly primary: string;
  readonly primaryHover: string;
  readonly primaryForeground: string;
  readonly secondary: string;
  readonly secondaryForeground: string;
  readonly muted: string;
  readonly mutedForeground: string;
  readonly accent: string;
  readonly accentForeground: string;
  readonly destructive: string;
  readonly destructiveForeground: string;

  readonly highlight: {
    readonly base: string;
    readonly hover: string;
    readonly subtle: string;
    readonly foreground: string;
  };

  readonly brand: {
    readonly teal: string;
    readonly tealHover: string;
    readonly tealForeground: string;
    readonly amber: string;
    readonly amberForeground: string;
    readonly light: string;
    readonly lightHover: string;
    readonly lightSubtle: string;
    readonly lightForeground: string;
  };

  readonly topbar: {
    readonly bg: string;
    readonly foreground: string;
    readonly muted: string;
    readonly border: string;
  };

  readonly sidebar: {
    readonly bg: string;
    readonly foreground: string;
    readonly muted: string;
    readonly border: string;
    readonly activeBg: string;
    readonly activeForeground: string;
    readonly cardBg: string;
    readonly cardBorder: string;
  };

  readonly game: Record<GameCategoryTheme, GameThemeTokens>;

  readonly status: {
    readonly easy: string;
    readonly medium: string;
    readonly hard: string;
    readonly notStarted: string;
    readonly success: string;
    readonly successSubtle: string;
    readonly successForeground: string;
    readonly error: string;
    readonly errorSubtle: string;
    readonly errorForeground: string;
  };

  readonly shadow: {
    readonly color: string;
  };
}

export const lightPalette: ColorPalette = {
  background: '#edf3fa',
  foreground: '#2d3f54',
  card: '#ffffff',
  cardForeground: '#2d3f54',
  popover: '#ffffff',
  popoverForeground: '#2d3f54',
  border: '#d5e0ec',
  input: '#d5e0ec',
  ring: '#3c93fa',

  primary: '#004c94',
  primaryHover: '#003970',
  primaryForeground: '#ffffff',
  secondary: '#edf2f7',
  secondaryForeground: '#2d3f54',
  muted: '#edf2f7',
  mutedForeground: '#5e7187',
  accent: '#e6f1fe',
  accentForeground: '#004c94',
  destructive: '#ef4444',
  destructiveForeground: '#f8fafc',

  highlight: {
    base: '#45f55e',
    hover: '#16e934',
    subtle: '#defee3',
    foreground: '#2d3f54',
  },

  brand: {
    teal: '#004c94',
    tealHover: '#003970',
    tealForeground: '#ffffff',
    amber: '#e7ab08',
    amberForeground: '#2d3f54',
    light: '#3c93fa',
    lightHover: '#1f7ef2',
    lightSubtle: '#e6f1fe',
    lightForeground: '#ffffff',
  },

  topbar: {
    bg: '#ffffff',
    foreground: '#2d3f54',
    muted: '#5e7187',
    border: '#d5e0ec',
  },

  sidebar: {
    bg: '#ffffff',
    foreground: '#2d3f54',
    muted: '#5e7187',
    border: '#d5e0ec',
    activeBg: '#004c94',
    activeForeground: '#ffffff',
    cardBg: '#edf3fa',
    cardBorder: '#d5e0ec',
  },

  game: {
    rose: {
      from: '#f43f5e',
      to: '#f1193d',
      subtle: '#fff0f2',
      foreground: '#d90d2f',
    },
    emerald: {
      from: '#1ccf7b',
      to: '#14b8a6',
      subtle: '#eefcf5',
      foreground: '#16a261',
    },
    purple: {
      from: '#7c3aed',
      to: '#4f46e5',
      subtle: '#f5f0fd',
      foreground: '#641de6',
    },
    blue: {
      from: '#3b82f6',
      to: '#3c5ede',
      subtle: '#eff5fe',
      foreground: '#0b5ce0',
    },
    amber: {
      from: '#f7c231',
      to: '#f59e0b',
      subtle: '#fefaf0',
      foreground: '#c77f05',
    },
  },

  status: {
    easy: '#1cb533',
    medium: '#e7ab08',
    hard: '#ef4444',
    notStarted: '#5e7187',
    success: '#45f55e',
    successSubtle: '#defee3',
    successForeground: '#2d3f54',
    error: '#dc2626',
    errorSubtle: '#fee2e2',
    errorForeground: '#7f1d1d',
  },

  shadow: {
    color: '#000000',
  },
} as const;

export const darkPalette: ColorPalette = {
  background: '#18222f',
  foreground: '#f2f5f9',
  card: '#223040',
  cardForeground: '#f2f5f9',
  popover: '#223040',
  popoverForeground: '#f2f5f9',
  border: '#364a60',
  input: '#364a60',
  ring: '#3c93fa',

  primary: '#3c93fa',
  primaryHover: '#1f7ef2',
  primaryForeground: '#141e29',
  secondary: '#2d3f54',
  secondaryForeground: '#f2f5f9',
  muted: '#2d3f54',
  mutedForeground: '#9eb0c4',
  accent: '#1c3e63',
  accentForeground: '#a6ccfd',
  destructive: '#7f1d1d',
  destructiveForeground: '#f8fafc',

  highlight: {
    base: '#45f55e',
    hover: '#16e934',
    subtle: '#1c4a24',
    foreground: '#affbb9',
  },

  brand: {
    teal: '#3c93fa',
    tealHover: '#1f7ef2',
    tealForeground: '#141e29',
    amber: '#f7c231',
    amberForeground: '#2d3f54',
    light: '#3c93fa',
    lightHover: '#1f7ef2',
    lightSubtle: '#203656',
    lightForeground: '#141e29',
  },

  topbar: {
    bg: '#202d3d',
    foreground: '#f2f5f9',
    muted: '#9eb0c4',
    border: '#34475c',
  },

  sidebar: {
    bg: '#202d3d',
    foreground: '#f2f5f9',
    muted: '#9eb0c4',
    border: '#34475c',
    activeBg: '#004c94',
    activeForeground: '#ffffff',
    cardBg: '#1b2634',
    cardBorder: '#34475c',
  },

  game: {
    rose: {
      from: '#e6193b',
      to: '#c11532',
      subtle: '#4d1922',
      foreground: '#f88699',
    },
    emerald: {
      from: '#1da566',
      to: '#188c7f',
      subtle: '#174530',
      foreground: '#63e3a7',
    },
    purple: {
      from: '#6726d9',
      to: '#4038c4',
      subtle: '#29194d',
      foreground: '#b486f8',
    },
    blue: {
      from: '#276ce2',
      to: '#3154c4',
      subtle: '#192b4d',
      foreground: '#86b4f8',
    },
    amber: {
      from: '#e6b119',
      to: '#c17d15',
      subtle: '#453817',
      foreground: '#fad16b',
    },
  },

  status: {
    easy: '#34d399',
    medium: '#f7c231',
    hard: '#f15b5b',
    notStarted: '#94a3b8',
    success: '#10b981',
    successSubtle: '#064e3b',
    successForeground: '#a7f3d0',
    error: '#f87171',
    errorSubtle: '#450a0a',
    errorForeground: '#fecaca',
  },

  shadow: {
    color: '#000000',
  },
} as const;

export const designTokens = {
  colors: {
    light: lightPalette,
    dark: darkPalette,
  },
  radius: {
    card: 24,
    banner: 16,
    pill: 12,
    control: 8,
    sm: 6,
    full: 9999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    '2xl': 32,
  },
  typography: {
    fontFamily: {
      sans: 'Inter',
    },
    fontSize: {
      xs: 12,
      sm: 13,
      base: 14,
      md: 16,
      lg: 18,
      xl: 24,
      '2xl': 30,
    },
  },
} as const;

export function getThemePalette(mode: ThemeMode = 'light'): ColorPalette {
  return mode === 'dark' ? darkPalette : lightPalette;
}
