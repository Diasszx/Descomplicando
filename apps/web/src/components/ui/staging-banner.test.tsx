import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { StagingBanner } from './staging-banner';

afterEach(() => {
  cleanup();
});

describe('StagingBanner', () => {
  it('deve renderizar o aviso quando o ambiente for staging', () => {
    render(<StagingBanner appEnv="staging" />);

    const banner = screen.getByRole('status');
    expect(banner.textContent).toContain(
      'Ambiente de Testes (Staging) — dados fictícios, separados da produção.',
    );
  });

  it('não deve renderizar nada em produção ou desenvolvimento', () => {
    const { container: prodContainer } = render(<StagingBanner appEnv="production" />);
    expect(prodContainer.innerHTML).toBe('');

    const { container: devContainer } = render(<StagingBanner appEnv="development" />);
    expect(devContainer.innerHTML).toBe('');
  });
});
