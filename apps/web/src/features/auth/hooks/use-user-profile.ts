import * as React from 'react';

export interface UserProfileOverrides {
  displayName?: string | undefined;
  photoDataUrl?: string | null | undefined;
  phone?: string | undefined;
  registration?: string | undefined;
}

const PROFILE_UPDATED_EVENT = 'fono:user-profile-updated';

function getStorageKey(userId: string): string {
  return `fono:user-profile:${userId}`;
}

function readStoredOverrides(userId: string | undefined): UserProfileOverrides {
  if (!userId || typeof window === 'undefined') {
    return {};
  }
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return {};
    }
    const record = parsed as Record<string, unknown>;
    return {
      displayName: typeof record.displayName === 'string' ? record.displayName : undefined,
      photoDataUrl:
        typeof record.photoDataUrl === 'string' || record.photoDataUrl === null
          ? record.photoDataUrl
          : undefined,
      phone: typeof record.phone === 'string' ? record.phone : undefined,
      registration: typeof record.registration === 'string' ? record.registration : undefined,
    };
  } catch {
    return {};
  }
}

function writeStoredOverrides(userId: string, overrides: UserProfileOverrides): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(getStorageKey(userId), JSON.stringify(overrides));
  } catch {
    // Armazenamento indisponível ou quota excedida — mantém apenas em memória nesta sessão
  }
}

export interface SaveProfilePayload {
  displayName: string;
  photoDataUrl: string | null;
  phone: string;
  registration: string;
}

export function useUserProfile(
  userId: string | undefined,
  fallbackName: string | undefined,
  fallbackPhotoUrl: string | null = null,
) {
  const [overrides, setOverrides] = React.useState<UserProfileOverrides>(() =>
    readStoredOverrides(userId),
  );

  React.useEffect(() => {
    setOverrides(readStoredOverrides(userId));
  }, [userId]);

  React.useEffect(() => {
    if (!userId || typeof window === 'undefined') {
      return;
    }

    const handleSync = (event: Event) => {
      const customEvent = event as CustomEvent<{ userId: string }>;
      if (customEvent.detail?.userId === userId) {
        setOverrides(readStoredOverrides(userId));
      }
    };

    window.addEventListener(PROFILE_UPDATED_EVENT, handleSync);
    return () => {
      window.removeEventListener(PROFILE_UPDATED_EVENT, handleSync);
    };
  }, [userId]);

  const saveProfile = React.useCallback(
    (payload: SaveProfilePayload) => {
      const next: UserProfileOverrides = {
        displayName: payload.displayName.trim() || undefined,
        photoDataUrl: payload.photoDataUrl,
        phone: payload.phone.trim() || undefined,
        registration: payload.registration.trim() || undefined,
      };
      setOverrides(next);

      if (userId) {
        writeStoredOverrides(userId, next);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent<{ userId: string }>(PROFILE_UPDATED_EVENT, {
              detail: { userId },
            }),
          );
        }
      }
    },
    [userId],
  );

  const resetPhoto = React.useCallback(() => {
    setOverrides((prev) => {
      const next: UserProfileOverrides = {
        ...prev,
        photoDataUrl: null,
      };
      if (userId) {
        writeStoredOverrides(userId, next);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent<{ userId: string }>(PROFILE_UPDATED_EVENT, {
              detail: { userId },
            }),
          );
        }
      }
      return next;
    });
  }, [userId]);

  const displayName = overrides.displayName?.trim() || fallbackName?.trim() || 'Usuário';
  const photoUrl =
    overrides.photoDataUrl !== undefined ? overrides.photoDataUrl : fallbackPhotoUrl ?? null;

  return {
    displayName,
    photoUrl,
    phone: overrides.phone ?? '',
    registration: overrides.registration ?? '',
    saveProfile,
    resetPhoto,
  };
}
