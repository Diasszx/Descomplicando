import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { env } from '../config/env';
import { EmailService } from '../email/email.service';
import { FcmPushService } from '../notifications/fcm-push.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AiConnectionsSchedulerService {
  private readonly logger = new Logger(AiConnectionsSchedulerService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly fcmPushService: FcmPushService,
  ) {}

  @Cron('0 3 * * *')
  async runDailyMaintenance(now: Date = new Date()): Promise<{
    expiredCount: number;
    warnedCount: number;
    purgedTokens: number;
    purgedAuditLogs: number;
  }> {
    if (!env.NOTIFICATIONS_SCHEDULER_ENABLED && env.NODE_ENV === 'test') {
      // Ainda permite chamada direta nos testes unitários
    }

    // 1. Marcar conexões expiradas por inatividade
    const expired = await this.prisma.aiConnection.updateMany({
      where: {
        status: 'ACTIVE',
        expiresAt: { lte: now },
      },
      data: {
        status: 'EXPIRED',
        endedAt: now,
        endReason: 'IDLE_EXPIRED',
      },
    });

    // 2. Avisar conexões a <= N dias da expiração (FR-008a)
    const warningHorizon = new Date(
      now.getTime() + env.AI_CONNECTION_EXPIRY_WARNING_DAYS * 24 * 60 * 60 * 1000,
    );
    const expiringSoon = await this.prisma.aiConnection.findMany({
      where: {
        status: 'ACTIVE',
        expiresAt: { gt: now, lte: warningHorizon },
        expiryWarningSentAt: null,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        aiClient: { select: { clientName: true } },
      },
    });

    let warnedCount = 0;
    const manageUrl = `${env.WEB_APP_URL}/configuracoes/conexoes-ia`;

    for (const conn of expiringSoon) {
      const daysRemaining = Math.max(
        1,
        Math.ceil((conn.expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
      );

      await this.emailService.sendAiConnectionExpiryWarning(conn.user.email, {
        userName: conn.user.name,
        clientName: conn.aiClient.clientName,
        daysRemaining,
        manageConnectionsUrl: manageUrl,
      });

      try {
        await this.fcmPushService.sendToUserAndroidDevices({
          userId: conn.user.id,
          copy: {
            title: 'Conexão de IA prestes a expirar',
            body: `Sua conexão com ${conn.aiClient.clientName} expira em ${daysRemaining} dias por falta de uso.`,
          },
          data: {
            type: 'AI_CONNECTION_EXPIRY_WARNING',
            connectionId: conn.id,
          },
        });
      } catch {
        // Best-effort push; e-mail já foi enviado
      }

      await this.prisma.aiConnection.update({
        where: { id: conn.id },
        data: { expiryWarningSentAt: now },
      });
      warnedCount += 1;
    }

    // 3. Purga de tokens expirados (> 7 dias) e logs de auditoria (> 365 dias)
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

    const [purgedTokens, purgedAuditLogs] = await Promise.all([
      this.prisma.oAuthAccessToken.deleteMany({
        where: { expiresAt: { lt: sevenDaysAgo } },
      }),
      this.prisma.aiAuditLog.deleteMany({
        where: { createdAt: { lt: oneYearAgo } },
      }),
    ]);

    this.logger.log(
      `Manutenção diária MCP: expired=${expired.count}, warned=${warnedCount}, purgedTokens=${purgedTokens.count}, purgedAuditLogs=${purgedAuditLogs.count}`,
    );

    return {
      expiredCount: expired.count,
      warnedCount,
      purgedTokens: purgedTokens.count,
      purgedAuditLogs: purgedAuditLogs.count,
    };
  }
}
