import { Injectable, NotFoundException } from '@nestjs/common';
import type { AiConnectionEndReason } from '@prisma/client';
import type {
  AiConnectionAuditListResponse,
  AiConnectionsListResponse,
} from '@fono/shared';
import { extractRedirectHost, scopesToStrings } from '../oauth/pkce.util';
import { PrismaService } from '../prisma/prisma.service';

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

@Injectable()
export class AiConnectionsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(
    userId: string,
    includeEnded = false,
  ): Promise<AiConnectionsListResponse> {
    const now = new Date();
    const ninetyDaysAgo = new Date(now.getTime() - NINETY_DAYS_MS);

    const connections = await this.prisma.aiConnection.findMany({
      where: {
        userId,
        ...(includeEnded
          ? {
              OR: [
                { status: 'ACTIVE' },
                { endedAt: { gte: ninetyDaysAgo } },
              ],
            }
          : { status: 'ACTIVE' }),
      },
      orderBy: [{ status: 'asc' }, { lastUsedAt: 'desc' }],
      include: {
        aiClient: { select: { clientName: true, redirectUris: true } },
      },
    });

    return {
      items: connections.map((conn) => {
        const msLeft = conn.expiresAt.getTime() - now.getTime();
        const daysUntilExpiry =
          conn.status === 'ACTIVE' ? Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24))) : 0;
        const firstRedirect = conn.aiClient.redirectUris[0] ?? '';

        return {
          id: conn.id,
          clientName: conn.aiClient.clientName,
          clientRedirectHost: extractRedirectHost(firstRedirect),
          scopes: scopesToStrings(conn.scopes),
          status: conn.status,
          createdAt: conn.createdAt.toISOString(),
          lastUsedAt: conn.lastUsedAt.toISOString(),
          expiresAt: conn.expiresAt.toISOString(),
          daysUntilExpiry,
          endedAt: conn.endedAt ? conn.endedAt.toISOString() : null,
          endReason: conn.endReason,
        };
      }),
    };
  }

  async revokeForUser(userId: string, connectionId: string): Promise<void> {
    const existing = await this.prisma.aiConnection.findFirst({
      where: { id: connectionId, userId },
      select: { id: true, status: true },
    });

    if (!existing) {
      throw new NotFoundException({
        statusCode: 404,
        code: 'AI_CONNECTION_NOT_FOUND',
        message: 'Conexão de IA não encontrada.',
      });
    }

    if (existing.status !== 'ACTIVE') {
      return;
    }

    await this.prisma.aiConnection.update({
      where: { id: existing.id },
      data: {
        status: 'REVOKED',
        endedAt: new Date(),
        endReason: 'USER_REVOKED',
      },
    });
  }

  async revokeAllForUser(userId: string, reason: AiConnectionEndReason): Promise<number> {
    const result = await this.prisma.aiConnection.updateMany({
      where: { userId, status: 'ACTIVE' },
      data: {
        status: 'REVOKED',
        endedAt: new Date(),
        endReason: reason,
      },
    });
    return result.count;
  }

  async listAuditLogsForConnection(
    userId: string,
    connectionId: string,
    page = 1,
    pageSize = 20,
  ): Promise<AiConnectionAuditListResponse> {
    const safePage = Math.max(1, page);
    const safeSize = Math.min(50, Math.max(1, pageSize));

    const existing = await this.prisma.aiConnection.findFirst({
      where: { id: connectionId, userId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException({
        statusCode: 404,
        code: 'AI_CONNECTION_NOT_FOUND',
        message: 'Conexão de IA não encontrada.',
      });
    }

    const ninetyDaysAgo = new Date(Date.now() - NINETY_DAYS_MS);
    const where = {
      aiConnectionId: connectionId,
      userId,
      createdAt: { gte: ninetyDaysAgo },
    };

    const [total, logs] = await Promise.all([
      this.prisma.aiAuditLog.count({ where }),
      this.prisma.aiAuditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safeSize,
        take: safeSize,
        include: {
          patient: { select: { name: true } },
        },
      }),
    ]);

    return {
      items: logs.map((log) => ({
        id: log.id,
        toolName: log.toolName,
        operation: log.operation,
        patientId: log.patientId,
        patientName: log.patient?.name ?? null,
        outcome: log.outcome,
        errorCode: log.errorCode,
        createdAt: log.createdAt.toISOString(),
      })),
      total,
    };
  }
}
