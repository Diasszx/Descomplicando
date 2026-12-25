import { Global, Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AiConnectionsController } from './ai-connections.controller';
import { AiConnectionsSchedulerService } from './ai-connections-scheduler.service';
import { AiConnectionsService } from './ai-connections.service';

@Global()
@Module({
  imports: [AuthModule, NotificationsModule],
  controllers: [AiConnectionsController],
  providers: [AiConnectionsService, AiConnectionsSchedulerService],
  exports: [AiConnectionsService, AiConnectionsSchedulerService],
})
export class AiConnectionsModule {}
