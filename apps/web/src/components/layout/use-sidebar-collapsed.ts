import * as React from 'react';

const STORAGE_KEY = 'fono:sidebar-collapsed';
const SYNC_EVENT = 'fono:sidebar-collapsed-changed';

function readStoredState(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeStoredState(collapsed: boolean): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, collapsed ? 'true' : 'false');
  } catch {
    // Armazenamento indisponível — mantém apenas em memória nesta sessão
  }
}

export function useSidebarCollapsed(): readonly [boolean, () => void] {
  const [isCollapsed, setIsCollapsed] = React.useState<boolean>(() => readStoredState());

  React.useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const handleSync = (event: Event) => {
      const customEvent = event as CustomEvent<boolean>;
      if (typeof customEvent.detail === 'boolean') {
        setIsCollapsed(customEvent.detail);
      } else {
        setIsCollapsed(readStoredState());
      }
    };

    window.addEventListener(SYNC_EVENT, handleSync);
    return () => {
      window.removeEventListener(SYNC_EVENT, handleSync);
    };
  }, []);

  const toggleCollapsed = React.useCallback(() => {
    setIsCollapsed((prev) => {
      const next = !prev;
      writeStoredState(next);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent<boolean>(SYNC_EVENT, { detail: next }));
      }
      return next;
    });
  }, []);

  return [isCollapsed, toggleCollapsed] as const;
}
