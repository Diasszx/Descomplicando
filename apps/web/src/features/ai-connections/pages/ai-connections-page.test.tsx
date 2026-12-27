import '@testing-library/jest-dom/vitest';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AiConnectionsPage } from './ai-connections-page';
import { aiConnectionsService } from '../services/ai-connections.service';

describe('AiConnectionsPage', () => {
  it('renderiza conexões ativas com dias até expiração e botão revogar', async () => {
    vi.spyOn(aiConnectionsService, 'listConnections').mockResolvedValueOnce({
      items: [
        {
          id: '550e8400-e29b-41d4-a716-446655440001',
          clientName: 'Muse',
          clientRedirectHost: 'muse.example',
          scopes: ['fono:read', 'fono:write'],
          status: 'ACTIVE',
          createdAt: '2026-12-25T03:00:00.000Z',
          lastUsedAt: '2026-12-25T04:00:00.000Z',
          expiresAt: '2027-01-24T04:00:00.000Z',
          daysUntilExpiry: 30,
          endedAt: null,
          endReason: null,
        },
      ],
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AiConnectionsPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Muse')).toBeInTheDocument();
    expect(screen.getByText(/30 dias/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Revogar/i })).toBeInTheDocument();
  });
});
