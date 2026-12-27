import { describe, expect, it } from 'vitest';
import {
  AiConnectionAuditListResponseSchema,
  AiConnectionsListResponseSchema,
} from './ai-connections.schema';

describe('AI connections schemas', () => {
  it('valida listagem de conexões e auditoria', () => {
    const list = AiConnectionsListResponseSchema.parse({
      items: [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          clientName: 'Muse',
          clientRedirectHost: 'muse.example',
          scopes: ['fono:read'],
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
    expect(list.items).toHaveLength(1);

    const audit = AiConnectionAuditListResponseSchema.parse({
      items: [],
      total: 0,
    });
    expect(audit.total).toBe(0);
  });
});
