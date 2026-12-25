import { describe, expect, it } from 'vitest';
import {
  isAllowedOAuthRedirectUri,
  OAuthAuthorizeQuerySchema,
  OAuthClientRegistrationRequestSchema,
  OAuthTokenRequestSchema,
} from './oauth.schema';

describe('OAuth schemas', () => {
  it('aceita redirect_uri https e loopback, rejeita http remoto e fragmentos', () => {
    expect(isAllowedOAuthRedirectUri('https://muse.example/oauth/callback')).toBe(true);
    expect(isAllowedOAuthRedirectUri('http://127.0.0.1:6274/callback')).toBe(true);
    expect(isAllowedOAuthRedirectUri('http://localhost:3001/callback')).toBe(true);
    expect(isAllowedOAuthRedirectUri('http://muse.example/callback')).toBe(false);
    expect(isAllowedOAuthRedirectUri('https://muse.example/callback#frag')).toBe(false);
  });

  it('sanitiza HTML em client_name no DCR', () => {
    const parsed = OAuthClientRegistrationRequestSchema.parse({
      client_name: '<b>Muse AI</b> ',
      redirect_uris: ['https://muse.example/callback'],
    });
    expect(parsed.client_name).toBe('Muse AI');
  });

  it('valida PKCE S256 em authorize e token', () => {
    const challenge = 'a'.repeat(43);
    const auth = OAuthAuthorizeQuerySchema.parse({
      response_type: 'code',
      client_id: 'fgc_123',
      redirect_uri: 'https://muse.example/cb',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      resource: 'https://api.fonogames.com.br/mcp',
    });
    expect(auth.scope).toBe('fono:read');

    const tokenReq = OAuthTokenRequestSchema.parse({
      grant_type: 'authorization_code',
      code: 'code-xyz',
      redirect_uri: 'https://muse.example/cb',
      client_id: 'fgc_123',
      code_verifier: 'b'.repeat(64),
      resource: 'https://api.fonogames.com.br/mcp',
    });
    expect(tokenReq.grant_type).toBe('authorization_code');
  });
});
