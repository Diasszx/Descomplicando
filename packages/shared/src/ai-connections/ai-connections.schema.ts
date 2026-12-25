import { z } from 'zod';
import { OAuthScopeStringSchema } from '../oauth/oauth.schema';

export const AI_CONNECTION_STATUSES = ['ACTIVE', 'REVOKED', 'EXPIRED'] as const;
export const AiConnectionStatusSchema = z.enum(AI_CONNECTION_STATUSES);
export type AiConnectionStatus = z.infer<typeof AiConnectionStatusSchema>;

export const AI_CONNECTION_END_REASONS = [
  'USER_REVOKED',
  'PASSWORD_CHANGED',
  'GLOBAL_LOGOUT',
  'ACCOUNT_DEACTIVATED',
  'ROLE_CHANGED',
  'REPLACED_BY_RECONNECT',
  'REFRESH_TOKEN_REUSE',
  'CLIENT_BLOCKED',
  'IDLE_EXPIRED',
] as const;
export const AiConnectionEndReasonSchema = z.enum(AI_CONNECTION_END_REASONS);
export type AiConnectionEndReason = z.infer<typeof AiConnectionEndReasonSchema>;

export const AiConnectionSummarySchema = z.object({
  id: z.string().uuid(),
  clientName: z.string(),
  clientRedirectHost: z.string(),
  scopes: z.array(OAuthScopeStringSchema),
  status: AiConnectionStatusSchema,
  createdAt: z.string().datetime(),
  lastUsedAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
  daysUntilExpiry: z.number().int().min(0),
  endedAt: z.string().datetime().nullable(),
  endReason: AiConnectionEndReasonSchema.nullable(),
});
export type AiConnectionSummary = z.infer<typeof AiConnectionSummarySchema>;

export const AiConnectionsListResponseSchema = z.object({
  items: z.array(AiConnectionSummarySchema),
});
export type AiConnectionsListResponse = z.infer<typeof AiConnectionsListResponseSchema>;

export const AiAuditOperationSchema = z.enum(['READ', 'WRITE']);
export type AiAuditOperation = z.infer<typeof AiAuditOperationSchema>;

export const AiAuditOutcomeSchema = z.enum(['SUCCESS', 'DENIED', 'ERROR']);
export type AiAuditOutcome = z.infer<typeof AiAuditOutcomeSchema>;

export const AiAuditLogEntrySchema = z.object({
  id: z.string().uuid(),
  toolName: z.string(),
  operation: AiAuditOperationSchema,
  patientId: z.string().uuid().nullable(),
  patientName: z.string().nullable(),
  outcome: AiAuditOutcomeSchema,
  errorCode: z.string().nullable(),
  createdAt: z.string().datetime(),
});
export type AiAuditLogEntry = z.infer<typeof AiAuditLogEntrySchema>;

export const AiConnectionAuditListResponseSchema = z.object({
  items: z.array(AiAuditLogEntrySchema),
  total: z.number().int().min(0),
});
export type AiConnectionAuditListResponse = z.infer<
  typeof AiConnectionAuditListResponseSchema
>;
