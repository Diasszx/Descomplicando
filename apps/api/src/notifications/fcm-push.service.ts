import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FirebaseAdminService } from '../auth/firebase-admin.service';
import { StructuredLoggerService } from '../common/logger/structured-logger.service';
import type { PushNotificationCopy } from './notification-message.builder';

export interface SendAndroidPushResult {
  sentCount: number;
  failedCount: number;
  skippedNoTokens: boolean;
  firstErrorCode: string | null;
}

const PERMANENT_INVALID_TOKEN_CODES = new Set<string>([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
]);

function extractErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string' && code.trim().length > 0) {
      return code.trim();
    }
  }
  return 'unknown_fcm_error';
}

@Injectable()
export class FcmPushService {
  private readonly logger = new StructuredLoggerService();

  constructor(
    private readonly prisma: PrismaService,
    private readonly firebaseAdminService: FirebaseAdminService,
  ) {}

  async sendToUserAndroidDevices(input: {
    userId: string;
    copy: PushNotificationCopy;
    data: Record<string, string>;
  }): Promise<SendAndroidPushResult> {
    const devices = await this.prisma.notificationDeviceToken.findMany({
      where: {
        userId: input.userId,
        platform: 'ANDROID',
        isActive: true,
      },
      select: {
        id: true,
        token: true,
      },
    });

    if (devices.length === 0) {
      return {
        sentCount: 0,
        failedCount: 0,
        skippedNoTokens: true,
        firstErrorCode: null,
      };
    }

    const messaging = this.firebaseAdminService.getMessaging();
    const tokens = devices.map((device) => device.token);

    try {
      const response = await messaging.sendEachForMulticast({
        tokens,
        notification: {
          title: input.copy.title,
          body: input.copy.body,
        },
        data: input.data,
        android: {
          priority: 'high',
          notification: {
            channelId: 'fono_weekly_goal',
            clickAction: 'FLUTTER_NOTIFICATION_CLICK',
          },
        },
      });

      const invalidDeviceIds: string[] = [];
      let firstErrorCode: string | null = null;

      response.responses.forEach((item, index) => {
        if (!item.success) {
          const errorCode = extractErrorCode(item.error);
          if (!firstErrorCode) {
            firstErrorCode = errorCode;
          }
          if (PERMANENT_INVALID_TOKEN_CODES.has(errorCode)) {
            const device = devices[index];
            if (device) {
              invalidDeviceIds.push(device.id);
            }
          }
        }
      });

      if (invalidDeviceIds.length > 0) {
        await this.prisma.notificationDeviceToken.updateMany({
          where: { id: { in: invalidDeviceIds } },
          data: {
            isActive: false,
            revokedAt: new Date(),
          },
        });

        this.logger.warn(
          {
            event: 'fcm_invalid_tokens_revoked',
            userId: input.userId,
            revokedCount: invalidDeviceIds.length,
          },
          'FcmPushService',
        );
      }

      return {
        sentCount: response.successCount,
        failedCount: response.failureCount,
        skippedNoTokens: false,
        firstErrorCode,
      };
    } catch (error) {
      const errorCode = extractErrorCode(error);
      this.logger.warn(
        {
          event: 'fcm_multicast_dispatch_failed',
          userId: input.userId,
          deviceCount: devices.length,
          errorCode,
        },
        'FcmPushService',
      );

      return {
        sentCount: 0,
        failedCount: devices.length,
        skippedNoTokens: false,
        firstErrorCode: errorCode,
      };
    }
  }
}
