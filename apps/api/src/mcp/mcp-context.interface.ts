import type { OAuthScope, UserRole } from '@prisma/client';
import type { McpErrorCode } from '@fono/shared';

export interface McpConnectionContext {
  connectionId: string;
  userId: string;
  displayName: string;
  role: Extract<UserRole, 'PROFISSIONAL' | 'PACIENTE' | 'AUTONOMO'>;
  professionalId: string | null;
  patientId: string | null;
  scopes: OAuthScope[];
  expiresAt: Date;
}

export interface McpAuthenticatedRequest {
  headers: Record<string, string | string[] | undefined>;
  mcpContext?: McpConnectionContext;
}

export interface McpToolExecutionResult {
  [key: string]: unknown;
  isError?: boolean;
  content: Array<{ type: 'text'; text: string }>;
}

export function mcpOk(data: unknown): McpToolExecutionResult {
  return {
    content: [{ type: 'text', text: JSON.stringify(data) }],
  };
}

export function mcpErr(code: McpErrorCode, message: string): McpToolExecutionResult {
  return {
    isError: true,
    content: [{ type: 'text', text: JSON.stringify({ error: code, message }) }],
  };
}

export function hasWriteScope(ctx: McpConnectionContext): boolean {
  return ctx.scopes.includes('WRITE');
}

export function calculateAgeYears(birthDate: Date, now: Date = new Date()): number {
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - birthDate.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && now.getUTCDate() < birthDate.getUTCDate())
  ) {
    age -= 1;
  }
  return Math.max(0, age);
}
