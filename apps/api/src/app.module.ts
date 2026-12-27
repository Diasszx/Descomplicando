import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { StructuredLoggerService } from './common/logger/structured-logger.service';
import { FonoThrottlerGuard } from './common/guards/fono-throttler.guard';
import { SafeHttpExceptionFilter } from './common/filters/safe-http-exception.filter';
import { PublicCorsMiddleware } from './common/cors/public-cors.middleware';
import { PrismaModule } from './prisma/prisma.module';
import { EmailModule } from './email/email.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { GamesModule } from './games/games.module';
import { PatientsModule } from './patients/patients.module';
import { NotificationsModule } from './notifications/notifications.module';
import { OAuthModule } from './oauth/oauth.module';
import { McpModule } from './mcp/mcp.module';
import { AiConnectionsModule } from './ai-connections/ai-connections.module';
import { VoiceModule } from './voice/voice.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    PrismaModule,
    EmailModule,
    HealthModule,
    AuthModule,
    GamesModule,
    PatientsModule,
    NotificationsModule,
    OAuthModule,
    McpModule,
    AiConnectionsModule,
    VoiceModule,
  ],
  providers: [
    StructuredLoggerService,
    {
      provide: APP_GUARD,
      useClass: FonoThrottlerGuard,
    },
    {
      provide: APP_FILTER,
      useClass: SafeHttpExceptionFilter,
    },
  ],
  exports: [StructuredLoggerService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(PublicCorsMiddleware)
      .forRoutes(
        '.well-known/oauth-protected-resource',
        '.well-known/oauth-protected-resource/mcp',
        '.well-known/oauth-authorization-server',
        'oauth/register',
        'oauth/token',
        'oauth/revoke',
        'mcp',
      );
  }
}
