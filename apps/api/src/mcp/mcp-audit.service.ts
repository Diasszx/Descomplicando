import { Injectable } from '@nestjs/common';
import type { AiAuditOperation, AiAuditOutcome } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { McpConnectionContext, McpToolExecutionResult } from './mcp-context.interface';

@Injectable()
export class McpAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(params: {
    ctx: McpConnectionContext;
    toolName: string;
    operation: AiAuditOperation;
    patientId?: string | null;
    outcome: AiAuditOutcome;
    errorCode?: string | null;
    durationMs: number;
  }): Promise<void> {
    await this.prisma.aiAuditLog.create({
      data: {
        aiConnectionId: params.ctx.connectionId,
        userId: params.ctx.userId,
        toolName: params.toolName.slice(0, 60),
        operation: params.operation,
        patientId: params.patientId ?? null,
        outcome: params.outcome,
        errorCode: params.errorCode ? params.errorCode.slice(0, 60) : null,
        durationMs: Math.max(0, Math.round(params.durationMs)),
      },
    });
  }

  async wrapTool<TArgs>(
    ctx: McpConnectionContext,
    toolName: string,
    operation: AiAuditOperation,
    args: TArgs,
    extractPatientId: (args: TArgs, result: McpToolExecutionResult) => string | null,
    handler: () => Promise<McpToolExecutionResult>,
  ): Promise<McpToolExecutionResult> {
    const started = Date.now();
    try {
      const result = await handler();
      const durationMs = Date.now() - started;
      const patientId = extractPatientId(args, result);

      let outcome: AiAuditOutcome = 'SUCCESS';
      let errorCode: string | null = null;
      if (result.isError) {
        const parsed = this.tryParseErrorCode(result);
        errorCode = parsed;
        outcome =
          parsed === 'WRITE_SCOPE_REQUIRED' ||
          parsed === 'ROLE_NOT_ALLOWED' ||
          parsed === 'PATIENT_NOT_FOUND' ||
          parsed === 'PATIENT_CREATE_RATE_LIMIT'
            ? 'DENIED'
            : 'ERROR';
      }

      await this.record({
        ctx,
        toolName,
        operation,
        patientId,
        outcome,
        errorCode,
        durationMs,
      });

      return result;
    } catch {
      const durationMs = Date.now() - started;
      await this.record({
        ctx,
        toolName,
        operation,
        patientId: null,
        outcome: 'ERROR',
        errorCode: 'INTERNAL_ERROR',
        durationMs,
      });
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              error: 'INTERNAL_ERROR',
              message: 'Não foi possível executar a operação solicitada.',
            }),
          },
        ],
      };
    }
  }

  private tryParseErrorCode(result: McpToolExecutionResult): string | null {
    try {
      const first = result.content[0]?.text;
      if (!first) return null;
      const parsed = JSON.parse(first) as Record<string, unknown>;
      return typeof parsed.error === 'string' ? parsed.error : null;
    } catch {
      return null;
    }
  }
}
