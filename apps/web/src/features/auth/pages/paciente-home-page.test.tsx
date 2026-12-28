import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameCatalogItem } from '@fono/shared';
import { PacienteHomePage } from './role-home-pages';

const mockUseGamesCatalog = vi.fn();

vi.mock('@/features/games/hooks/use-games-catalog', () => ({
  useGamesCatalog: () => mockUseGamesCatalog(),
}));

vi.mock('@/features/games/hooks/use-game-history', () => ({
  useGameHistory: () => ({
    data: { items: [] },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock('../components/role-home-shell', () => ({
  RoleHomeShell: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

const RELEASED_GAME: GameCatalogItem = {
  id: 'game-1',
  slug: 'associacao-som-imagem',
  name: 'Associação Som-Imagem',
  description: 'Ouça o som e escolha a figura correspondente.',
  categoryLabel: 'Fonoaudiologia',
  mechanicType: 'ASSOCIACAO',
  theme: 'EMERALD',
  coverImagePath: null,
  runtimeType: 'INTERNAL',
  levelsCount: 3,
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/paciente']}>
      <Routes>
        <Route path="/paciente" element={<PacienteHomePage />} />
        <Route path="/jogos/:slug" element={<div>Tela do jogo</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('PacienteHomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('exibe exclusivamente os jogos reais liberados pela API e nenhum jogo fictício', () => {
    mockUseGamesCatalog.mockReturnValue({
      data: { items: [RELEASED_GAME] },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    renderPage();

    expect(screen.getByText('Associação Som-Imagem')).toBeInTheDocument();
    expect(screen.getByText('3 Níveis')).toBeInTheDocument();

    expect(screen.queryByText('A-E-I-O-U (Vogais)')).not.toBeInTheDocument();
    expect(screen.queryByText('Consciência Fonológica dos Animais')).not.toBeInTheDocument();
    expect(screen.queryByText('Raciocínio & Números Sonoros')).not.toBeInTheDocument();
  });

  it('navega para a rota do jogo ao clicar no card liberado', () => {
    mockUseGamesCatalog.mockReturnValue({
      data: { items: [RELEASED_GAME] },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Iniciar Associação Som-Imagem/i }));
    expect(screen.getByText('Tela do jogo')).toBeInTheDocument();
  });

  it('exibe estado vazio quando nenhum jogo foi liberado no plano terapêutico', () => {
    mockUseGamesCatalog.mockReturnValue({
      data: { items: [] },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    renderPage();

    expect(screen.getByText('Nenhum jogo liberado no momento')).toBeInTheDocument();
    expect(screen.queryByText('A-E-I-O-U (Vogais)')).not.toBeInTheDocument();
  });

  it('exibe skeleton durante o carregamento', () => {
    mockUseGamesCatalog.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
    });

    renderPage();

    expect(screen.getByLabelText('Carregando jogos liberados')).toHaveAttribute('aria-busy', 'true');
  });

  it('exibe alerta de erro e permite tentar novamente', () => {
    const refetch = vi.fn();
    mockUseGamesCatalog.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch,
    });

    renderPage();

    expect(
      screen.getByText('Não foi possível carregar os jogos liberados no seu plano terapêutico.'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Tentar novamente/i }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
