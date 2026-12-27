import {
  computePkceS256Challenge,
  extractRedirectHost,
  generateOpaqueToken,
  parseRequestedScopes,
  scopesToStrings,
  sha256Hex,
  verifyPkceS256,
} from './pkce.util';
import { OAuthTokensService } from './oauth-tokens.service';
import type { PrismaService } from '../prisma/prisma.service';

describe('OAuth PKCE & TokensService', () => {
  it('gera e valida PKCE S256 corretamente', () => {
    const verifier = 'v'.repeat(64);
    const challenge = computePkceS256Challenge(verifier);
    expect(verifyPkceS256(verifier, challenge)).toBe(true);
    expect(verifyPkceS256('x'.repeat(64), challenge)).toBe(false);
    expect(generateOpaqueToken('fgat_').startsWith('fgat_')).toBe(true);
    expect(parseRequestedScopes('fono:write')).toEqual(['READ', 'WRITE']);
    expect(scopesToStrings(['READ', 'WRITE'])).toEqual(['fono:read', 'fono:write']);
    expect(extractRedirectHost('https://muse.example/oauth/callback')).toBe('muse.example');
  });

  it('revoga a conexão inteira ao detectar reuso de refresh token rotacionado', async () => {
    const updateMany = jest.fn().mockResolvedValue({ count: 1 });
    const prisma = {
      oAuthRefreshToken: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'rt-1',
          tokenHash: sha256Hex('fgrt_reused'),
          aiConnectionId: 'conn-1',
          rotatedAt: new Date('2026-12-20T00:00:00Z'),
          aiConnection: {
            id: 'conn-1',
            aiClient: { clientId: 'fgc_muse', status: 'ACTIVE' },
            user: { status: 'ACTIVE', deletedAt: null, role: 'PROFISSIONAL' },
            status: 'ACTIVE',
            roleAtGrant: 'PROFISSIONAL',
            expiresAt: new Date('2027-01-25T00:00:00Z'),
          },
        }),
      },
      aiConnection: { updateMany },
    } as unknown as PrismaService;

    const service = new OAuthTokensService(prisma);

    await expect(
      service.exchangeToken({
        grant_type: 'refresh_token',
        refresh_token: 'fgrt_reused',
        client_id: 'fgc_muse',
      }),
    ).rejects.toThrow();

    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'conn-1', status: 'ACTIVE' },
        data: expect.objectContaining({
          status: 'REVOKED',
          endReason: 'REFRESH_TOKEN_REUSE',
        }),
      }),
    );
  });

  it('calcula expiração por inatividade diferenciada por perfil (30d profissional / 90d demais)', () => {
    const service = new OAuthTokensService({} as PrismaService);
    const base = new Date('2026-12-25T00:00:00.000Z');
    const profExp = service.computeIdleExpiryDate('PROFISSIONAL', base);
    const patExp = service.computeIdleExpiryDate('PACIENTE', base);

    expect(Math.round((profExp.getTime() - base.getTime()) / 86400000)).toBe(30);
    expect(Math.round((patExp.getTime() - base.getTime()) / 86400000)).toBe(90);
  });
});
