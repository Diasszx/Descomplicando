import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { GameDetailResponse } from '@fono/shared';
import { ClinicalContextProvider } from '@/features/patients/context/clinical-context';
import { gamesApiService } from '../services/games-api.service';
import { GameRunner } from './game-runner';

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({
    session: {
      user: {
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Usuário Autônomo',
        email: 'auto@fonogames.local',
        role: 'AUTONOMO',
      },
    },
  }),
}));

vi.mock('@/features/auth/services/firebase-auth.service', () => ({
  getCurrentIdToken: vi.fn().mockResolvedValue('mock-token-123'),
}));

const MOCK_GAME: GameDetailResponse = {
  id: '22222222-2222-2222-2222-222222222222',
  slug: 'associacao-som-imagem',
  name: 'Associação Som-Imagem',
  description: 'Jogo piloto',
  categoryLabel: 'Discriminação Auditiva',
  theme: 'EMERALD',
  coverImagePath: null,
  mechanicType: 'ASSOCIACAO',
  runtimeType: 'INTERNAL',
  externalUrl: null,
  levelsCount: 1,
  levels: [
    {
      id: '33333333-3333-3333-3333-333333333331',
      levelNumber: 1,
      title: 'Nível 1 — Fácil',
      difficultyLabel: '2 opções',
      isUnlocked: true,
      isCompleted: false,
      config: {
        mechanicType: 'ASSOCIACAO',
        rounds: [
          {
            stimulusId: 'bola',
            stimulusLabel: 'Bola',
            audioPath: 'associacao-som-imagem/nivel-1/audio/bola.mp3',
            correctOptionId: 'opt-bola',
            options: [
              { optionId: 'opt-bola', label: 'Bola', imagePath: 'associacao-som-imagem/nivel-1/img/bola.png', imageAlt: 'Bola' },
              { optionId: 'opt-casa', label: 'Casa', imagePath: 'associacao-som-imagem/nivel-1/img/casa.png', imageAlt: 'Casa' },
            ],
          },
        ],
      },
    },
  ],
};

describe('GameRunner (ABANDONED & keepalive)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal(
      'Audio',
      vi.fn().mockImplementation(() => ({
        play: vi.fn().mockResolvedValue(undefined),
        pause: vi.fn(),
        currentTime: 0,
        onended: null,
        onerror: null,
      })),
    );
  });

  it('deve abrir diálogo de confirmação ao sair e encerrar sessão como ABANDONED', async () => {
    vi.spyOn(gamesApiService, 'startSession').mockResolvedValue({
      sessionId: 'bbbb1111-1111-1111-1111-111111111111',
      gameId: MOCK_GAME.id,
      levelId: MOCK_GAME.levels[0]!.id,
      patientId: null,
      origin: 'TESTE_PROFISSIONAL_AUTONOMO',
      status: 'IN_PROGRESS',
      startedAt: new Date().toISOString(),
    });

    const finishSpy = vi.spyOn(gamesApiService, 'finishSession').mockResolvedValue({
      id: 'bbbb1111-1111-1111-1111-111111111111',
      gameId: MOCK_GAME.id,
      gameName: MOCK_GAME.name,
      gameSlug: MOCK_GAME.slug,
      levelId: MOCK_GAME.levels[0]!.id,
      levelNumber: 1,
      levelTitle: 'Nível 1 — Fácil',
      patientId: null,
      patientName: null,
      origin: 'TESTE_PROFISSIONAL_AUTONOMO',
      status: 'ABANDONED',
      startedAt: new Date().toISOString(),
      endedAt: new Date().toISOString(),
      correctCount: 0,
      errorCount: 0,
      totalAttempts: 0,
      durationSeconds: 5,
      accuracyPercentage: 0,
    });

    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ClinicalContextProvider>
            <GameRunner game={MOCK_GAME} />
          </ClinicalContextProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Iniciar Nível 1/i }));

    const exitBtn = await screen.findByRole('button', { name: /Sair do jogo/i });
    fireEvent.click(exitBtn);

    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Sim, sair e salvar progresso/i }));

    await waitFor(() => {
      expect(finishSpy).toHaveBeenCalledWith('bbbb1111-1111-1111-1111-111111111111', {
        status: 'ABANDONED',
      });
    });
  });

  it('deve disparar finishSessionKeepalive uma única vez ao receber evento pagehide com sessão ativa', async () => {
    vi.spyOn(gamesApiService, 'startSession').mockResolvedValue({
      sessionId: 'cccc1111-1111-1111-1111-111111111111',
      gameId: MOCK_GAME.id,
      levelId: MOCK_GAME.levels[0]!.id,
      patientId: null,
      origin: 'TESTE_PROFISSIONAL_AUTONOMO',
      status: 'IN_PROGRESS',
      startedAt: new Date().toISOString(),
    });

    const keepaliveSpy = vi.spyOn(gamesApiService, 'finishSessionKeepalive').mockImplementation(() => {});

    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ClinicalContextProvider>
            <GameRunner game={MOCK_GAME} />
          </ClinicalContextProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Iniciar Nível 1/i }));
    await screen.findByRole('button', { name: /Sair do jogo/i });

    window.dispatchEvent(new Event('pagehide'));
    window.dispatchEvent(new Event('pagehide'));

    expect(keepaliveSpy).toHaveBeenCalledTimes(1);
    expect(keepaliveSpy.mock.calls[0]?.[0]).toBe('cccc1111-1111-1111-1111-111111111111');
  });
});
