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

  readonly warm: {
    readonly coral: string;
    readonly coralHover: string;
    readonly coralStrong: string;
    readonly coralForeground: string;
    readonly coralSubtle: string;
    readonly coralSubtleForeground: string;
    readonly amber: string;
    readonly amberHover: string;
    readonly amberForeground: string;
    readonly amberSubtle: string;
    readonly amberSubtleForeground: string;
    readonly peach: string;
    readonly peachBorder: string;
    readonly peachForeground: string;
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
  background: '#f4f7f9',
  foreground: '#0a3d52',
  card: '#ffffff',
  cardForeground: '#0a3d52',
  popover: '#ffffff',
  popoverForeground: '#0a3d52',
  border: '#d2dfe6',
  input: '#d2dfe6',
  ring: '#16a5ca',

  primary: '#0d698b',
  primaryHover: '#09516c',
  primaryForeground: '#ffffff',
  secondary: '#e8f0f4',
  secondaryForeground: '#0a3d52',
  muted: '#e8f0f4',
  mutedForeground: '#537282',
  accent: '#e5f5fa',
  accentForeground: '#0d698b',
  destructive: '#ef4444',
  destructiveForeground: '#f8fafc',

  highlight: {
    base: '#1ecae8',
    hover: '#12b4d1',
    subtle: '#dff8fc',
    foreground: '#0a3d52',
  },

  brand: {
    teal: '#0d698b',
    tealHover: '#09516c',
    tealForeground: '#ffffff',
    amber: '#e7ab08',
    amberForeground: '#0a3d52',
    light: '#16a5ca',
    lightHover: '#118fb0',
    lightSubtle: '#e5f5fa',
    lightForeground: '#ffffff',
  },

  warm: {
    coral: '#e86f52',
    coralHover: '#d65a3d',
    coralStrong: '#c1462e',
    coralForeground: '#ffffff',
    coralSubtle: '#fdf0e8',
    coralSubtleForeground: '#97361e',
    amber: '#f2a93b',
    amberHover: '#de9324',
    amberForeground: '#0a3d52',
    amberSubtle: '#fef6e6',
    amberSubtleForeground: '#8c560b',
    peach: '#fdf0e8',
    peachBorder: '#f4d3be',
    peachForeground: '#913b27',
  },

  topbar: {
    bg: '#0a4054',
    foreground: '#ffffff',
    muted: '#b3d0dc',
    border: '#19556b',
  },

  sidebar: {
    bg: '#0a4054',
    foreground: '#ffffff',
    muted: '#b3d0dc',
    border: '#19556b',
    activeBg: '#155770',
    activeForeground: '#ffffff',
    cardBg: '#063141',
    cardBorder: '#27657d',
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
  background: '#091f26',
  foreground: '#eef5f7',
  card: '#0f2b35',
  cardForeground: '#eef5f7',
  popover: '#0f2b35',
  popoverForeground: '#eef5f7',
  border: '#204550',
  input: '#204550',
  ring: '#20b9d9',

  primary: '#1aa7d1',
  primaryHover: '#1389ae',
  primaryForeground: '#07222d',
  secondary: '#193742',
  secondaryForeground: '#eef5f7',
  muted: '#193742',
  mutedForeground: '#99b8c2',
  accent: '#164251',
  accentForeground: '#99e2f5',
  destructive: '#7f1d1d',
  destructiveForeground: '#f8fafc',

  highlight: {
    base: '#1ecae8',
    hover: '#12b4d1',
    subtle: '#164251',
    foreground: '#0a3d52',
  },

  brand: {
    teal: '#1aa7d1',
    tealHover: '#1389ae',
    tealForeground: '#07222d',
    amber: '#f7c231',
    amberForeground: '#0a3d52',
    light: '#17b5dc',
    lightHover: '#1298b8',
    lightSubtle: '#183f4d',
    lightForeground: '#07222d',
  },

  warm: {
    coral: '#ee8063',
    coralHover: '#e56847',
    coralStrong: '#dc5834',
    coralForeground: '#ffffff',
    coralSubtle: '#4a261c',
    coralSubtleForeground: '#f9cbb6',
    amber: '#f6b846',
    amberHover: '#e8a223',
    amberForeground: '#083141',
    amberSubtle: '#4a361c',
    amberSubtleForeground: '#f8dca0',
    peach: '#452b1c',
    peachBorder: '#79462a',
    peachForeground: '#f9d4be',
  },

  topbar: {
    bg: '#072636',
    foreground: '#eef5f7',
    muted: '#9ec2cd',
    border: '#1b3f4d',
  },

  sidebar: {
    bg: '#072636',
    foreground: '#eef5f7',
    muted: '#9ec2cd',
    border: '#1b3f4d',
    activeBg: '#145167',
    activeForeground: '#ffffff',
    cardBg: '#06212e',
    cardBorder: '#20485b',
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
      sans: 'Montserrat',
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
