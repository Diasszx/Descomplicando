import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { WeeklyGoalProgressService } from './weekly-goal-progress.service';
import { FcmPushService } from './fcm-push.service';
import { NotificationsSchedulerService } from './notifications-scheduler.service';

@Module({
  imports: [AuthModule],
  controllers: [NotificationsController],
  providers: [
    WeeklyGoalProgressService,
    FcmPushService,
    NotificationsService,
    NotificationsSchedulerService,
  ],
  exports: [WeeklyGoalProgressService, NotificationsService, FcmPushService],
})
export class NotificationsModule {}
