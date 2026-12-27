import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { OAuthScope } from '@prisma/client';
import type { OAuthScopeString } from '@fono/shared';

export function generateOpaqueToken(prefix: 'fgat_' | 'fgrt_' | 'fgc_' | 'fgac_' | 'fginv_'): string {
  return `${prefix}${randomBytes(32).toString('base64url')}`;
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

export function computePkceS256Challenge(codeVerifier: string): string {
  return createHash('sha256').update(codeVerifier, 'ascii').digest('base64url');
}

export function verifyPkceS256(codeVerifier: string, expectedChallenge: string): boolean {
  const computed = computePkceS256Challenge(codeVerifier);
  const a = Buffer.from(computed, 'utf8');
  const b = Buffer.from(expectedChallenge, 'utf8');
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

export function parseRequestedScopes(rawScope?: string): OAuthScope[] {
  const tokens = (rawScope ?? 'fono:read')
    .split(/\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const scopes = new Set<OAuthScope>(['READ']);
  for (const token of tokens) {
    if (token === 'fono:write') {
      scopes.add('WRITE');
    } else if (token === 'fono:read') {
      scopes.add('READ');
    }
  }
  return Array.from(scopes);
}

export function scopesToStrings(scopes: readonly OAuthScope[]): OAuthScopeString[] {
  const result: OAuthScopeString[] = [];
  if (scopes.includes('READ')) {
    result.push('fono:read');
  }
  if (scopes.includes('WRITE')) {
    result.push('fono:write');
  }
  return result;
}

export function extractRedirectHost(redirectUri: string): string {
  try {
    const parsed = new URL(redirectUri);
    return parsed.host;
  } catch {
    return redirectUri;
  }
}
