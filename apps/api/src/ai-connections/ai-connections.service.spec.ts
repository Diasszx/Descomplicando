import { AiConnectionsSchedulerService } from './ai-connections-scheduler.service';
import type { EmailService } from '../email/email.service';
import type { FcmPushService } from '../notifications/fcm-push.service';
import type { PrismaService } from '../prisma/prisma.service';

describe('AiConnectionsSchedulerService', () => {
  it('expira conexões inativas e envia aviso 7 dias antes', async () => {
    const sendWarning = jest.fn().mockResolvedValue({ sent: true });
    const sendPush = jest.fn().mockResolvedValue({
      sentCount: 1,
      failedCount: 0,
      skippedNoTokens: false,
      firstErrorCode: null,
    });
    const updateConn = jest.fn().mockResolvedValue({});

    const prisma = {
      aiConnection: {
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'conn-soon',
            expiresAt: new Date('2027-01-01T00:00:00.000Z'),
            user: { id: 'u-1', name: 'Dra. Carla', email: 'carla@fono.com' },
            aiClient: { clientName: 'Muse' },
          },
        ]),
        update: updateConn,
      },
      oAuthAccessToken: { deleteMany: jest.fn().mockResolvedValue({ count: 5 }) },
      aiAuditLog: { deleteMany: jest.fn().mockResolvedValue({ count: 0 }) },
    } as unknown as PrismaService;

    const scheduler = new AiConnectionsSchedulerService(
      prisma,
      { sendAiConnectionExpiryWarning: sendWarning } as unknown as EmailService,
      { sendToUserAndroidDevices: sendPush } as unknown as FcmPushService,
    );

    const result = await scheduler.runDailyMaintenance(new Date('2026-12-26T00:00:00.000Z'));

    expect(result.expiredCount).toBe(2);
    expect(result.warnedCount).toBe(1);
    expect(sendWarning).toHaveBeenCalledWith(
      'carla@fono.com',
      expect.objectContaining({ clientName: 'Muse', daysRemaining: 6 }),
    );
    expect(sendPush).toHaveBeenCalled();
    expect(updateConn).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'conn-soon' } }),
    );
  });
});
