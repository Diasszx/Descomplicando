import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  GameSessionSummary,
  RecordGameAttemptRequest,
  StartGameSessionRequest,
  StartGameSessionResponse,
} from '@fono/shared';
import { getCurrentIdToken } from '@/features/auth/services/firebase-auth.service';
import { gamesApiService } from '../services/games-api.service';

export function useGameSession() {
  const queryClient = useQueryClient();
  const [activeSession, setActiveSession] = useState<StartGameSessionResponse | null>(null);
  const [completedSummary, setCompletedSummary] = useState<GameSessionSummary | null>(null);
  const [syncWarning, setSyncWarning] = useState<string | null>(null);

  const activeSessionRef = useRef<StartGameSessionResponse | null>(null);
  const finalizedSessionsRef = useRef<Set<string>>(new Set());
  const cachedTokenRef = useRef<string | null>(null);
  const failedAttemptsRef = useRef<Array<{ sessionId: string; payload: RecordGameAttemptRequest }>>(
    [],
  );

  // Mantém um token recente em memória para uso síncrono no evento pagehide (keepalive)
  useEffect(() => {
    let mounted = true;
    const refreshCachedToken = async () => {
      try {
        const token = await getCurrentIdToken(false);
        if (mounted) {
          cachedTokenRef.current = token;
        }
      } catch {
        // Ignora em ambientes sem sessão Firebase ativa
      }
    };

    if (activeSession) {
      void refreshCachedToken();
    }
    return () => {
      mounted = false;
    };
  }, [activeSession]);

  useEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);

  const startMutation = useMutation({
    mutationFn: (payload: StartGameSessionRequest) => gamesApiService.startSession(payload),
    onSuccess: (session) => {
      setCompletedSummary(null);
      setSyncWarning(null);
      failedAttemptsRef.current = [];
      setActiveSession(session);
    },
  });

  const recordAttempt = useCallback((payload: RecordGameAttemptRequest) => {
    const current = activeSessionRef.current;
    if (!current || finalizedSessionsRef.current.has(current.sessionId)) {
      return;
    }

    void gamesApiService.recordAttempt(current.sessionId, payload).catch(() => {
      failedAttemptsRef.current.push({ sessionId: current.sessionId, payload });
      setSyncWarning(
        'Algumas tentativas tiveram instabilidade de conexão e serão reenviadas ao finalizar.',
      );
    });
  }, []);

  const flushFailedAttempts = useCallback(async (sessionId: string) => {
    const pending = failedAttemptsRef.current.filter((item) => item.sessionId === sessionId);
    if (pending.length === 0) {
      return;
    }

    const remaining: Array<{ sessionId: string; payload: RecordGameAttemptRequest }> = [];
    for (const item of pending) {
      try {
        await gamesApiService.recordAttempt(item.sessionId, item.payload);
      } catch {
        remaining.push(item);
      }
    }
    failedAttemptsRef.current = remaining;
  }, []);

  const finishMutation = useMutation({
    mutationFn: async ({
      sessionId,
      status,
    }: {
      sessionId: string;
      status: 'COMPLETED' | 'ABANDONED';
    }) => {
      await flushFailedAttempts(sessionId);
      return gamesApiService.finishSession(sessionId, { status });
    },
    onSuccess: (summary) => {
      finalizedSessionsRef.current.add(summary.id);
      setActiveSession(null);
      setSyncWarning(null);
      if (summary.status === 'COMPLETED') {
        setCompletedSummary(summary);
      }
      void queryClient.invalidateQueries({ queryKey: ['games'] });
    },
  });

  const finishActiveSession = useCallback(
    async (status: 'COMPLETED' | 'ABANDONED'): Promise<GameSessionSummary | null> => {
      const current = activeSessionRef.current;
      if (!current || finalizedSessionsRef.current.has(current.sessionId)) {
        return null;
      }
      finalizedSessionsRef.current.add(current.sessionId);
      try {
        return await finishMutation.mutateAsync({ sessionId: current.sessionId, status });
      } catch (error) {
        finalizedSessionsRef.current.delete(current.sessionId);
        throw error;
      }
    },
    [finishMutation],
  );

  // Captura confiável de abandono no fechamento da aba/navegador
  useEffect(() => {
    const triggerKeepaliveAbandon = () => {
      const current = activeSessionRef.current;
      if (!current || finalizedSessionsRef.current.has(current.sessionId)) {
        return;
      }
      finalizedSessionsRef.current.add(current.sessionId);
      gamesApiService.finishSessionKeepalive(current.sessionId, cachedTokenRef.current);
    };

    const handlePageHide = () => {
      triggerKeepaliveAbandon();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        triggerKeepaliveAbandon();
      }
    };

    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const resetSummary = useCallback(() => {
    setCompletedSummary(null);
    setSyncWarning(null);
  }, []);

  return {
    activeSession,
    completedSummary,
    syncWarning,
    isStarting: startMutation.isPending,
    startError: startMutation.error,
    isFinishing: finishMutation.isPending,
    finishError: finishMutation.error,
    startSession: startMutation.mutateAsync,
    recordAttempt,
    finishActiveSession,
    resetSummary,
  };
}
