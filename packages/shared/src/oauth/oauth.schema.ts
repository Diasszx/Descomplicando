import { z } from 'zod';

export const OAUTH_SCOPE_STRINGS = ['fono:read', 'fono:write'] as const;
export const OAuthScopeStringSchema = z.enum(OAUTH_SCOPE_STRINGS);
export type OAuthScopeString = z.infer<typeof OAuthScopeStringSchema>;

export const AI_TERMS_CURRENT_VERSION = '2026-12-v1';

const stripHtmlTags = (value: string): string => value.replace(/<[^>]*>/g, '').trim();

export function isAllowedOAuthRedirectUri(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.hash) {
      return false;
    }
    if (url.protocol === 'https:') {
      return Boolean(url.hostname);
    }
    if (url.protocol === 'http:') {
      return url.hostname === '127.0.0.1' || url.hostname === 'localhost';
    }
    return false;
  } catch {
    return false;
  }
}

export function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname) && !url.hash;
  } catch {
    return false;
  }
}

export const OAuthRedirectUriSchema = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine(
    isAllowedOAuthRedirectUri,
    'redirect_uri deve usar https:// ou http://localhost|127.0.0.1 sem fragmento (#).',
  );

export const OAuthHttpsUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine(isHttpsUrl, 'URL deve utilizar protocolo https:// válido.');

export const OAuthClientRegistrationRequestSchema = z.object({
  client_name: z
    .string()
    .transform(stripHtmlTags)
    .pipe(z.string().min(1, 'client_name é obrigatório.').max(120)),
  redirect_uris: z
    .array(OAuthRedirectUriSchema)
    .min(1, 'Informe pelo menos uma redirect_uri válida.')
    .max(5, 'Máximo de 5 redirect_uris permitidas.'),
  client_uri: OAuthHttpsUrlSchema.optional(),
  logo_uri: OAuthHttpsUrlSchema.optional(),
  grant_types: z.array(z.enum(['authorization_code', 'refresh_token'])).optional(),
  response_types: z.array(z.enum(['code'])).optional(),
  token_endpoint_auth_method: z.literal('none').optional(),
});
export type OAuthClientRegistrationRequest = z.infer<
  typeof OAuthClientRegistrationRequestSchema
>;

export const OAuthClientRegistrationResponseSchema = z.object({
  client_id: z.string(),
  client_id_issued_at: z.number().int(),
  client_name: z.string(),
  redirect_uris: z.array(z.string()),
  grant_types: z.array(z.enum(['authorization_code', 'refresh_token'])),
  response_types: z.array(z.literal('code')),
  token_endpoint_auth_method: z.literal('none'),
});
export type OAuthClientRegistrationResponse = z.infer<
  typeof OAuthClientRegistrationResponseSchema
>;

export const OAuthAuthorizeQuerySchema = z.object({
  response_type: z.literal('code'),
  client_id: z.string().trim().min(1).max(2048),
  redirect_uri: OAuthRedirectUriSchema,
  code_challenge: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{43,128}$/, 'code_challenge inválido.'),
  code_challenge_method: z.literal('S256'),
  scope: z.string().trim().optional().default('fono:read'),
  state: z.string().trim().max(512).optional(),
  resource: z.string().trim().url('resource deve ser uma URL válida.'),
});
export type OAuthAuthorizeQuery = z.infer<typeof OAuthAuthorizeQuerySchema>;

export const OAuthTokenRequestSchema = z.discriminatedUnion('grant_type', [
  z.object({
    grant_type: z.literal('authorization_code'),
    code: z.string().trim().min(1),
    redirect_uri: OAuthRedirectUriSchema,
    client_id: z.string().trim().min(1).max(2048),
    code_verifier: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9\-._~]{43,128}$/, 'code_verifier inválido.'),
    resource: z.string().trim().url(),
  }),
  z.object({
    grant_type: z.literal('refresh_token'),
    refresh_token: z.string().trim().min(1),
    client_id: z.string().trim().min(1).max(2048),
    resource: z.string().trim().url().optional(),
  }),
]);
export type OAuthTokenRequest = z.infer<typeof OAuthTokenRequestSchema>;

export const OAuthTokenResponseSchema = z.object({
  access_token: z.string(),
  token_type: z.literal('Bearer'),
  expires_in: z.number().int().positive(),
  refresh_token: z.string(),
  scope: z.string(),
});
export type OAuthTokenResponse = z.infer<typeof OAuthTokenResponseSchema>;

export const OAuthRevokeRequestSchema = z.object({
  token: z.string().trim().min(1),
  token_type_hint: z.enum(['access_token', 'refresh_token']).optional(),
  client_id: z.string().trim().min(1).max(2048).optional(),
});
export type OAuthRevokeRequest = z.infer<typeof OAuthRevokeRequestSchema>;

export const OAuthConsentRequestDetailsSchema = z.object({
  requestId: z.string().uuid(),
  client: z.object({
    name: z.string(),
    redirectHost: z.string(),
    logoUri: z.string().nullable(),
  }),
  requestedScopes: z.array(OAuthScopeStringSchema),
  user: z.object({
    name: z.string(),
    role: z.enum(['PROFISSIONAL', 'PACIENTE', 'AUTONOMO']),
  }),
  termsRequired: z.boolean(),
  termsVersion: z.string(),
  existingConnection: z
    .object({
      id: z.string().uuid(),
      scopes: z.array(OAuthScopeStringSchema),
    })
    .nullable(),
});
export type OAuthConsentRequestDetails = z.infer<
  typeof OAuthConsentRequestDetailsSchema
>;

export const OAuthConsentDecisionRequestSchema = z.object({
  approve: z.boolean(),
  grantWrite: z.boolean().default(false),
  acceptTermsVersion: z.string().trim().max(20).optional(),
});
export type OAuthConsentDecisionRequest = z.infer<
  typeof OAuthConsentDecisionRequestSchema
>;

export const OAuthConsentDecisionResponseSchema = z.object({
  redirectUrl: z.string().url(),
});
export type OAuthConsentDecisionResponse = z.infer<
  typeof OAuthConsentDecisionResponseSchema
>;
