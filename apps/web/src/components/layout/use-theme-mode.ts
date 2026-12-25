import * as React from 'react';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'tera:theme-mode';
const THEME_CHANGE_EVENT = 'tera:theme-change';

function readStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const raw = window.localStorage?.getItem(STORAGE_KEY);
    return raw === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function writeStoredTheme(mode: ThemeMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage?.setItem(STORAGE_KEY, mode);
  } catch {
    // Fallback silencioso quando storage está indisponível
  }
}

function applyThemeClass(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', mode === 'dark');
}

export function initializeThemeMode(): ThemeMode {
  const mode = readStoredTheme();
  applyThemeClass(mode);
  return mode;
}

export function useThemeMode() {
  const [theme, setThemeState] = React.useState<ThemeMode>(() => {
    const initial = readStoredTheme();
    applyThemeClass(initial);
    return initial;
  });

  React.useEffect(() => {
    const handleSync = (event: Event) => {
      const customEvent = event as CustomEvent<ThemeMode>;
      const nextMode = customEvent.detail === 'dark' ? 'dark' : 'light';
      setThemeState(nextMode);
      applyThemeClass(nextMode);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        const nextMode = event.newValue === 'dark' ? 'dark' : 'light';
        setThemeState(nextMode);
        applyThemeClass(nextMode);
      }
    };

    window.addEventListener(THEME_CHANGE_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const setTheme = React.useCallback((nextMode: ThemeMode) => {
    setThemeState(nextMode);
    writeStoredTheme(nextMode);
    applyThemeClass(nextMode);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_CHANGE_EVENT, { detail: nextMode }));
    }
  }, []);

  const toggleTheme = React.useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [setTheme, theme]);

  return {
    theme,
    isDark: theme === 'dark',
    setTheme,
    toggleTheme,
  };
}
