import { Module } from '@nestjs/common';
import { OAuthModule } from '../oauth/oauth.module';
import { McpAuditService } from './mcp-audit.service';
import { McpBearerGuard } from './mcp-bearer.guard';
import { McpController } from './mcp.controller';
import { McpServerFactory } from './mcp-server.factory';
import { McpClinicalReadService } from './services/mcp-clinical-read.service';
import { McpClinicalWriteService } from './services/mcp-clinical-write.service';
import { McpSelfService } from './services/mcp-self.service';

@Module({
  imports: [OAuthModule],
  controllers: [McpController],
  providers: [
    McpBearerGuard,
    McpAuditService,
    McpClinicalReadService,
    McpClinicalWriteService,
    McpSelfService,
    McpServerFactory,
  ],
  exports: [
    McpClinicalReadService,
    McpClinicalWriteService,
    McpSelfService,
    McpServerFactory,
  ],
})
export class McpModule {}
