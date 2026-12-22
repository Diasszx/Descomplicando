import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_FEATURED_GAMES,
  FEATURED_BANNER_INTERVAL_MS,
  GamesFeaturedBanner,
} from './games-featured-banner';

describe('GamesFeaturedBanner', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('exibe thumbnail, nome e habilidades trabalhadas do primeiro jogo', () => {
    render(<GamesFeaturedBanner />);

    const first = DEFAULT_FEATURED_GAMES[0]!;
    expect(screen.getByRole('heading', { name: first.name })).toBeInTheDocument();
    expect(screen.getByAltText(`Thumbnail do jogo ${first.name}`)).toHaveAttribute(
      'src',
      first.thumbnailUrl,
    );
    for (const skill of first.skills) {
      expect(screen.getByText(skill)).toBeInTheDocument();
    }
    expect(screen.getByText(`1 / ${DEFAULT_FEATURED_GAMES.length}`)).toBeInTheDocument();
  });

  it('avança automaticamente para o próximo jogo a cada 5 segundos e reinicia o ciclo', () => {
    render(<GamesFeaturedBanner />);

    expect(
      screen.getByRole('heading', { name: DEFAULT_FEATURED_GAMES[0]!.name }),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(FEATURED_BANNER_INTERVAL_MS);
    });
    expect(
      screen.getByRole('heading', { name: DEFAULT_FEATURED_GAMES[1]!.name }),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(FEATURED_BANNER_INTERVAL_MS * 4);
    });
    expect(
      screen.getByRole('heading', { name: DEFAULT_FEATURED_GAMES[0]!.name }),
    ).toBeInTheDocument();
  });

  it('permite navegar manualmente entre os jogos pelos botões de seta', () => {
    render(<GamesFeaturedBanner />);

    fireEvent.click(screen.getByRole('button', { name: 'Próximo jogo' }));
    expect(
      screen.getByRole('heading', { name: DEFAULT_FEATURED_GAMES[1]!.name }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Jogo anterior' }));
    expect(
      screen.getByRole('heading', { name: DEFAULT_FEATURED_GAMES[0]!.name }),
    ).toBeInTheDocument();
  });

  it('quando onlyAvailableGames=true e não há jogos liberados, não renderiza o banner', () => {
    const { container } = render(<GamesFeaturedBanner games={[]} onlyAvailableGames />);
    expect(container.firstChild).toBeNull();
  });

  it('quando onlyAvailableGames=true, exibe exclusivamente os jogos presentes no catálogo do usuário', () => {
    const releasedGame = {
      id: 'game-1',
      slug: 'associacao-som-imagem',
      name: 'Associação Som-Imagem',
      description: 'Jogo liberado no plano terapêutico.',
      categoryLabel: 'Fonoaudiologia',
      mechanicType: 'ASSOCIACAO' as const,
      theme: 'EMERALD' as const,
      coverImagePath: null,
      runtimeType: 'INTERNAL' as const,
      levelsCount: 3,
    };

    render(<GamesFeaturedBanner games={[releasedGame]} onlyAvailableGames />);

    expect(screen.getByRole('heading', { name: 'Associação Som-Imagem' })).toBeInTheDocument();
    expect(screen.getByText('1 / 1')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Próximo jogo' })).not.toBeInTheDocument();
    expect(screen.queryByText('Eco das Palavras')).not.toBeInTheDocument();
    expect(screen.queryByText('Detetive das Sílabas')).not.toBeInTheDocument();
  });
});
