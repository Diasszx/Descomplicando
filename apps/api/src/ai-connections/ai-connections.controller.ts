import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  AiConnectionAuditListResponse,
  AiConnectionsListResponse,
} from '@fono/shared';
import {
  AiConnectionAuditListResponseDto,
  AiConnectionsListResponseDto,
} from '../openapi/dto/api.dto';
import {
  CurrentUser,
  type CurrentAuthUser,
} from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { SessionReadyGuard } from '../auth/guards/session-ready.guard';
import { AiConnectionsService } from './ai-connections.service';

@ApiTags('ai-connections')
@ApiBearerAuth('bearer')
@Controller('ai-connections')
@UseGuards(FirebaseAuthGuard, SessionReadyGuard, RolesGuard)
@Roles('PROFISSIONAL', 'PACIENTE', 'AUTONOMO')
export class AiConnectionsController {
  constructor(private readonly aiConnectionsService: AiConnectionsService) {}

  @Get()
  @ApiOperation({
    operationId: 'listAiConnections',
    summary: 'Lista as conexões de IA do usuário autenticado',
  })
  @ApiOkResponse({ type: AiConnectionsListResponseDto })
  async list(
    @CurrentUser() user: CurrentAuthUser,
    @Query('includeEnded') includeEnded?: string,
  ): Promise<AiConnectionsListResponse> {
    return this.aiConnectionsService.listForUser(user.id, includeEnded === 'true');
  }

  @Delete(':connectionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    operationId: 'revokeAiConnection',
    summary: 'Revoga uma conexão de IA do usuário autenticado',
  })
  async revoke(
    @CurrentUser() user: CurrentAuthUser,
    @Param('connectionId', new ParseUUIDPipe()) connectionId: string,
  ): Promise<void> {
    await this.aiConnectionsService.revokeForUser(user.id, connectionId);
  }

  @Get(':connectionId/audit')
  @ApiOperation({
    operationId: 'listAiConnectionAudit',
    summary: 'Lista o histórico de auditoria (90 dias) de uma conexão de IA',
  })
  @ApiOkResponse({ type: AiConnectionAuditListResponseDto })
  async listAudit(
    @CurrentUser() user: CurrentAuthUser,
    @Param('connectionId', new ParseUUIDPipe()) connectionId: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ): Promise<AiConnectionAuditListResponse> {
    return this.aiConnectionsService.listAuditLogsForConnection(
      user.id,
      connectionId,
      page ? Number(page) : 1,
      pageSize ? Number(pageSize) : 20,
    );
  }
}
