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
});
