import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { ZodValidationPipe } from 'nestjs-zod';
import {
  FinishGameSessionRequestSchema,
  RecordGameAttemptRequestSchema,
  StartGameSessionRequestSchema,
  type FinishGameSessionRequest,
  type GameAttemptResponse,
  type GameCatalogResponse,
  type GameDetailResponse,
  type GameSessionDetail,
  type GameSessionHistoryResponse,
  type GameSessionSummary,
  type RecordGameAttemptRequest,
  type StartGameSessionRequest,
  type StartGameSessionResponse,
} from '@fono/shared';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { SessionReadyGuard } from '../auth/guards/session-ready.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, type CurrentAuthUser } from '../auth/decorators/current-user.decorator';
import { GamesService } from './games.service';
import { GameSessionsService } from './game-sessions.service';
import {
  FinishGameSessionRequestDto,
  GameAttemptResponseDto,
  GameCatalogResponseDto,
  GameDetailResponseDto,
  GameSessionDetailDto,
  GameSessionHistoryResponseDto,
  GameSessionSummaryDto,
  RecordGameAttemptRequestDto,
  StartGameSessionRequestDto,
  StartGameSessionResponseDto,
} from '../openapi/dto/api.dto';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createUuidPipe(label: string): ParseUUIDPipe {
  return new ParseUUIDPipe({
    exceptionFactory: () => new BadRequestException(`Identificador de ${label} inválido.`),
  });
}

@ApiTags('games')
@ApiBearerAuth('bearer')
@Controller('games')
@UseGuards(FirebaseAuthGuard, SessionReadyGuard, RolesGuard)
export class GamesController {
  constructor(
    private readonly gamesService: GamesService,
    private readonly gameSessionsService: GameSessionsService,
  ) {}

  @Get()
  @Roles('ADMIN', 'PROFISSIONAL', 'PACIENTE', 'AUTONOMO')
  @ApiOperation({ operationId: 'listGamesCatalog', summary: 'Lista catálogo de jogos disponíveis para o usuário' })
  @ApiOkResponse({ type: GameCatalogResponseDto })
  async listCatalog(@CurrentUser() actor: CurrentAuthUser | undefined): Promise<GameCatalogResponse> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    return this.gamesService.listCatalog(actor);
  }

  @Post('sessions')
  @HttpCode(HttpStatus.CREATED)
  @Roles('ADMIN', 'PROFISSIONAL', 'PACIENTE', 'AUTONOMO')
  @ApiOperation({ operationId: 'startGameSession', summary: 'Inicia uma sessão de jogo' })
  @ApiBody({ type: StartGameSessionRequestDto })
  @ApiCreatedResponse({ type: StartGameSessionResponseDto })
  async startSession(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Body(new ZodValidationPipe(StartGameSessionRequestSchema)) body: StartGameSessionRequest,
  ): Promise<StartGameSessionResponse> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    return this.gameSessionsService.startSession(actor, body);
  }

  @Get('sessions/history')
  @Roles('ADMIN', 'PROFISSIONAL', 'PACIENTE', 'AUTONOMO')
  @ApiOperation({ operationId: 'listGameSessionHistory', summary: 'Lista histórico de sessões de jogo' })
  @ApiQuery({ name: 'patientId', required: false, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiOkResponse({ type: GameSessionHistoryResponseDto })
  async listHistory(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Query('patientId') patientId?: string,
    @Query('limit') limitRaw?: string,
  ): Promise<GameSessionHistoryResponse> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    if (patientId && !UUID_REGEX.test(patientId)) {
      throw new BadRequestException('Identificador de paciente inválido.');
    }
    const parsedLimit = limitRaw ? Number.parseInt(limitRaw, 10) : 20;
    const limit = Number.isNaN(parsedLimit) ? 20 : parsedLimit;
    return this.gameSessionsService.listHistory(actor, patientId, limit);
  }

  @Get('sessions/:sessionId')
  @Roles('ADMIN', 'PROFISSIONAL', 'PACIENTE', 'AUTONOMO')
  @ApiOperation({ operationId: 'getGameSessionDetail', summary: 'Obtém detalhes e tentativas de uma sessão' })
  @ApiOkResponse({ type: GameSessionDetailDto })
  async getSessionDetail(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Param('sessionId', createUuidPipe('sessão')) sessionId: string,
  ): Promise<GameSessionDetail> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    return this.gameSessionsService.getSessionDetail(actor, sessionId);
  }

  @Post('sessions/:sessionId/attempts')
  @Roles('ADMIN', 'PROFISSIONAL', 'PACIENTE', 'AUTONOMO')
  @ApiOperation({ operationId: 'recordGameAttempt', summary: 'Registra uma tentativa de rodada na sessão' })
  @ApiBody({ type: RecordGameAttemptRequestDto })
  @ApiCreatedResponse({ type: GameAttemptResponseDto })
  @ApiOkResponse({ type: GameAttemptResponseDto })
  async recordAttempt(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Param('sessionId', createUuidPipe('sessão')) sessionId: string,
    @Body(new ZodValidationPipe(RecordGameAttemptRequestSchema)) body: RecordGameAttemptRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<GameAttemptResponse> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    const result = await this.gameSessionsService.recordAttempt(actor, sessionId, body);
    res.status(result.created ? HttpStatus.CREATED : HttpStatus.OK);
    return result.attempt;
  }

  @Patch('sessions/:sessionId/finish')
  @HttpCode(HttpStatus.OK)
  @Roles('ADMIN', 'PROFISSIONAL', 'PACIENTE', 'AUTONOMO')
  @ApiOperation({ operationId: 'finishGameSession', summary: 'Encerra uma sessão de jogo e calcula telemetria' })
  @ApiBody({ type: FinishGameSessionRequestDto })
  @ApiOkResponse({ type: GameSessionSummaryDto })
  async finishSession(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Param('sessionId', createUuidPipe('sessão')) sessionId: string,
    @Body(new ZodValidationPipe(FinishGameSessionRequestSchema)) body: FinishGameSessionRequest,
  ): Promise<GameSessionSummary> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    return this.gameSessionsService.finishSession(actor, sessionId, body);
  }

  @Get(':slug')
  @Roles('ADMIN', 'PROFISSIONAL', 'PACIENTE', 'AUTONOMO')
  @ApiOperation({ operationId: 'getGameBySlug', summary: 'Obtém detalhes e níveis de um jogo pelo slug' })
  @ApiQuery({ name: 'patientId', required: false, type: String })
  @ApiOkResponse({ type: GameDetailResponseDto })
  async getGameBySlug(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Param('slug') slug: string,
    @Query('patientId') patientId?: string,
  ): Promise<GameDetailResponse> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    if (patientId && !UUID_REGEX.test(patientId)) {
      throw new BadRequestException('Identificador de paciente inválido.');
    }
    return this.gamesService.getGameBySlug(actor, slug, patientId);
  }
}
