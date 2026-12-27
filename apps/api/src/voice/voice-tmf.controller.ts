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
  Put,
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
  CreateVoiceTmfPrescriptionRequestSchema,
  FinishVoiceTmfSessionRequestSchema,
  RecordVoiceTmfAttemptRequestSchema,
  StartVoiceTmfSessionRequestSchema,
  type ActiveVoiceTmfPrescriptionResponse,
  type CreateVoiceTmfPrescriptionRequest,
  type FinishVoiceTmfSessionRequest,
  type RecordVoiceTmfAttemptRequest,
  type StartVoiceTmfSessionRequest,
  type StartVoiceTmfSessionResponse,
  type VoiceTmfAttemptSummary,
  type VoiceTmfPrescription,
  type VoiceTmfSessionDetail,
  type VoiceTmfSessionHistoryResponse,
} from '@fono/shared';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { SessionReadyGuard } from '../auth/guards/session-ready.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, type CurrentAuthUser } from '../auth/decorators/current-user.decorator';
import {
  ActiveVoiceTmfPrescriptionResponseDto,
  CreateVoiceTmfPrescriptionRequestDto,
  FinishVoiceTmfSessionRequestDto,
  RecordVoiceTmfAttemptRequestDto,
  StartVoiceTmfSessionRequestDto,
  StartVoiceTmfSessionResponseDto,
  VoiceTmfAttemptSummaryDto,
  VoiceTmfPrescriptionDto,
  VoiceTmfSessionDetailDto,
  VoiceTmfSessionHistoryResponseDto,
} from '../openapi/dto/api.dto';
import { VoiceTmfService } from './voice-tmf.service';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createUuidPipe(label: string): ParseUUIDPipe {
  return new ParseUUIDPipe({
    exceptionFactory: () => new BadRequestException(`Identificador de ${label} inválido.`),
  });
}

@ApiTags('voice')
@ApiBearerAuth('bearer')
@Controller('voice/tmf')
@UseGuards(FirebaseAuthGuard, SessionReadyGuard, RolesGuard)
export class VoiceTmfController {
  constructor(private readonly voiceTmfService: VoiceTmfService) {}

  @Put('prescriptions')
  @Roles('ADMIN', 'PROFISSIONAL', 'AUTONOMO')
  @ApiOperation({
    operationId: 'upsertVoiceTmfPrescription',
    summary: 'Salva ou substitui a prescrição ativa de Tempo Máximo de Fonação do paciente',
  })
  @ApiBody({ type: CreateVoiceTmfPrescriptionRequestDto })
  @ApiOkResponse({ type: VoiceTmfPrescriptionDto })
  async upsertPrescription(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Body(new ZodValidationPipe(CreateVoiceTmfPrescriptionRequestSchema))
    body: CreateVoiceTmfPrescriptionRequest,
  ): Promise<VoiceTmfPrescription> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    return this.voiceTmfService.upsertPrescription(actor, body);
  }

  @Get('prescriptions/active')
  @Roles('ADMIN', 'PROFISSIONAL', 'AUTONOMO', 'PACIENTE')
  @ApiOperation({
    operationId: 'getActiveVoiceTmfPrescription',
    summary: 'Obtém a prescrição ativa de TMF do paciente atual ou informado',
  })
  @ApiQuery({ name: 'patientId', required: false, type: String })
  @ApiOkResponse({ type: ActiveVoiceTmfPrescriptionResponseDto })
  async getActivePrescription(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Query('patientId') patientId?: string,
  ): Promise<ActiveVoiceTmfPrescriptionResponse> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    if (patientId && !UUID_REGEX.test(patientId)) {
      throw new BadRequestException('Identificador de paciente inválido.');
    }
    return this.voiceTmfService.getActivePrescription(actor, patientId);
  }

  @Post('sessions')
  @HttpCode(HttpStatus.CREATED)
  @Roles('ADMIN', 'PROFISSIONAL', 'AUTONOMO', 'PACIENTE')
  @ApiOperation({
    operationId: 'startVoiceTmfSession',
    summary: 'Inicia uma sessão de Tempo Máximo de Fonação',
  })
  @ApiBody({ type: StartVoiceTmfSessionRequestDto })
  @ApiCreatedResponse({ type: StartVoiceTmfSessionResponseDto })
  async startSession(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Body(new ZodValidationPipe(StartVoiceTmfSessionRequestSchema))
    body: StartVoiceTmfSessionRequest,
  ): Promise<StartVoiceTmfSessionResponse> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    return this.voiceTmfService.startSession(actor, body);
  }

  @Post('sessions/:sessionId/attempts')
  @HttpCode(HttpStatus.CREATED)
  @Roles('ADMIN', 'PROFISSIONAL', 'AUTONOMO', 'PACIENTE')
  @ApiOperation({
    operationId: 'recordVoiceTmfAttempt',
    summary: 'Registra tempo e áudio gravado de uma tentativa de TMF',
  })
  @ApiBody({ type: RecordVoiceTmfAttemptRequestDto })
  @ApiCreatedResponse({ type: VoiceTmfAttemptSummaryDto })
  async recordAttempt(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Param('sessionId', createUuidPipe('sessão')) sessionId: string,
    @Body(new ZodValidationPipe(RecordVoiceTmfAttemptRequestSchema))
    body: RecordVoiceTmfAttemptRequest,
  ): Promise<VoiceTmfAttemptSummary> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    return this.voiceTmfService.recordAttempt(actor, sessionId, body);
  }

  @Patch('sessions/:sessionId/finish')
  @HttpCode(HttpStatus.OK)
  @Roles('ADMIN', 'PROFISSIONAL', 'AUTONOMO', 'PACIENTE')
  @ApiOperation({
    operationId: 'finishVoiceTmfSession',
    summary: 'Finaliza a sessão de TMF e calcula a avaliação consolidada',
  })
  @ApiBody({ type: FinishVoiceTmfSessionRequestDto })
  @ApiOkResponse({ type: VoiceTmfSessionDetailDto })
  async finishSession(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Param('sessionId', createUuidPipe('sessão')) sessionId: string,
    @Body(new ZodValidationPipe(FinishVoiceTmfSessionRequestSchema))
    body: FinishVoiceTmfSessionRequest,
  ): Promise<VoiceTmfSessionDetail> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    return this.voiceTmfService.finishSession(actor, sessionId, body);
  }

  @Get('sessions/history')
  @Roles('ADMIN', 'PROFISSIONAL', 'AUTONOMO', 'PACIENTE')
  @ApiOperation({
    operationId: 'listVoiceTmfHistory',
    summary: 'Lista histórico de sessões de Tempo Máximo de Fonação',
  })
  @ApiQuery({ name: 'patientId', required: false, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiOkResponse({ type: VoiceTmfSessionHistoryResponseDto })
  async listHistory(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Query('patientId') patientId?: string,
    @Query('limit') limitRaw?: string,
  ): Promise<VoiceTmfSessionHistoryResponse> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    if (patientId && !UUID_REGEX.test(patientId)) {
      throw new BadRequestException('Identificador de paciente inválido.');
    }
    const parsedLimit = limitRaw ? Number.parseInt(limitRaw, 10) : 20;
    const limit = Number.isNaN(parsedLimit) ? 20 : parsedLimit;
    return this.voiceTmfService.listHistory(actor, patientId, limit);
  }

  @Get('sessions/:sessionId')
  @Roles('ADMIN', 'PROFISSIONAL', 'AUTONOMO', 'PACIENTE')
  @ApiOperation({
    operationId: 'getVoiceTmfSessionDetail',
    summary: 'Obtém detalhes, tentativas e avaliação de uma sessão de TMF',
  })
  @ApiOkResponse({ type: VoiceTmfSessionDetailDto })
  async getSessionDetail(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Param('sessionId', createUuidPipe('sessão')) sessionId: string,
  ): Promise<VoiceTmfSessionDetail> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    return this.voiceTmfService.getSessionDetail(actor, sessionId);
  }

  @Get('attempts/:attemptId/audio')
  @Roles('ADMIN', 'PROFISSIONAL', 'AUTONOMO', 'PACIENTE')
  @ApiOperation({
    operationId: 'downloadVoiceTmfAttemptAudio',
    summary: 'Retorna o arquivo de áudio gravado em uma tentativa de TMF',
  })
  async getAttemptAudio(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Param('attemptId', createUuidPipe('tentativa')) attemptId: string,
    @Res() res: Response,
  ): Promise<void> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    const audio = await this.voiceTmfService.getAttemptAudio(actor, attemptId);
    res.setHeader('Content-Type', audio.mimeType);
    res.setHeader('Content-Length', String(audio.buffer.length));
    res.setHeader('Content-Disposition', `inline; filename="${audio.fileName}"`);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(audio.buffer);
  }
}
