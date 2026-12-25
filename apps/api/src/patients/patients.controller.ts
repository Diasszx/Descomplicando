import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ZodValidationPipe } from 'nestjs-zod';
import {
  ConfirmPatientInviteRequestSchema,
  CreatePatientRequestSchema,
  UpdatePatientRequestSchema,
  type ClinicalPatientsContextResponse,
  type ConfirmPatientInviteRequest,
  type CreatePatientRequest,
  type CreatePatientResponse,
  type PatientInviteActionResponse,
  type PatientsListResponse,
  type UpdatePatientRequest,
  type UpdatePatientResponse,
} from '@fono/shared';
import { Throttle } from '@nestjs/throttler';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { SessionReadyGuard } from '../auth/guards/session-ready.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, type CurrentAuthUser } from '../auth/decorators/current-user.decorator';
import {
  ConfirmPatientInviteRequestDto,
  CreatePatientRequestDto,
  CreatePatientResponseDto,
  PatientInviteActionResponseDto,
  PatientsListResponseDto,
  UpdatePatientRequestDto,
  UpdatePatientResponseDto,
} from '../openapi/dto/api.dto';
import { PatientsService } from './patients.service';
import { PatientInvitesService } from './patient-invites.service';

@ApiTags('patients')
@ApiBearerAuth('bearer')
@Controller('patients')
@UseGuards(FirebaseAuthGuard, SessionReadyGuard, RolesGuard)
export class PatientsController {
  constructor(
    private readonly patientsService: PatientsService,
    private readonly invitesService: PatientInvitesService,
  ) {}

  @Get()
  @Roles('PROFISSIONAL', 'AUTONOMO')
  @ApiOperation({
    operationId: 'listPatients',
    summary: 'Lista os pacientes ativos da carteira do profissional autenticado',
  })
  @ApiOkResponse({ type: PatientsListResponseDto })
  async listPatients(
    @CurrentUser() actor: CurrentAuthUser | undefined,
  ): Promise<PatientsListResponse> {
    if (!actor) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }
    return this.patientsService.listPatients(actor);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles('PROFISSIONAL', 'AUTONOMO')
  @ApiOperation({
    operationId: 'createPatient',
    summary: 'Cadastra um novo paciente com credenciais e jogos reais liberados',
  })
  @ApiBody({ type: CreatePatientRequestDto })
  @ApiCreatedResponse({ type: CreatePatientResponseDto })
  async createPatient(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Body(new ZodValidationPipe(CreatePatientRequestSchema)) body: CreatePatientRequest,
  ): Promise<CreatePatientResponse> {
    if (!actor) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }
    return this.patientsService.createPatient(actor, body);
  }

  @Get('context-options')
  @Roles('PROFISSIONAL', 'AUTONOMO')
  @ApiOperation({
    operationId: 'listPatientContextOptions',
    summary: 'Lista opções resumidas de pacientes para alternância de contexto clínico',
  })
  async listContextOptions(
    @CurrentUser() actor: CurrentAuthUser | undefined,
  ): Promise<ClinicalPatientsContextResponse> {
    if (!actor) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }
    return this.patientsService.listContextOptions(actor);
  }

  @Patch(':patientId')
  @Roles('PROFISSIONAL', 'AUTONOMO')
  @ApiOperation({
    operationId: 'updatePatient',
    summary: 'Atualiza dados cadastrais e jogos liberados de um paciente da carteira',
  })
  @ApiBody({ type: UpdatePatientRequestDto })
  @ApiOkResponse({ type: UpdatePatientResponseDto })
  async updatePatient(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Param(
      'patientId',
      new ParseUUIDPipe({
        exceptionFactory: () =>
          new BadRequestException('Identificador de paciente inválido.'),
      }),
    )
    patientId: string,
    @Body(new ZodValidationPipe(UpdatePatientRequestSchema)) body: UpdatePatientRequest,
  ): Promise<UpdatePatientResponse> {
    if (!actor) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }
    return this.patientsService.updatePatient(actor, patientId, body);
  }

  @Delete(':patientId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles('PROFISSIONAL', 'AUTONOMO')
  @ApiOperation({
    operationId: 'deletePatient',
    summary: 'Remove (soft-delete) um paciente da carteira do profissional',
  })
  async deletePatient(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Param(
      'patientId',
      new ParseUUIDPipe({
        exceptionFactory: () =>
          new BadRequestException('Identificador de paciente inválido.'),
      }),
    )
    patientId: string,
  ): Promise<void> {
    if (!actor) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }
    await this.patientsService.deletePatient(actor, patientId);
  }

  @Post(':patientId/invite/confirm')
  @HttpCode(HttpStatus.OK)
  @Roles('PROFISSIONAL')
  @ApiOperation({
    operationId: 'confirmPatientInvite',
    summary: 'Confirma (e opcionalmente corrige o e-mail) e envia o convite de ativação de paciente criado pela IA',
  })
  @ApiBody({ type: ConfirmPatientInviteRequestDto })
  @ApiOkResponse({ type: PatientInviteActionResponseDto })
  async confirmInvite(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Param('patientId', new ParseUUIDPipe()) patientId: string,
    @Body(new ZodValidationPipe(ConfirmPatientInviteRequestSchema))
    body: ConfirmPatientInviteRequest,
  ): Promise<PatientInviteActionResponse> {
    if (!actor) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }
    const { inviteSent } = await this.invitesService.confirmInvite(actor, patientId, body);
    const list = await this.patientsService.listPatients(actor);
    const patient = list.items.find((p) => p.id === patientId);
    if (!patient) {
      throw new BadRequestException('Paciente não encontrado após confirmação.');
    }
    return { patient, inviteSent };
  }

  @Post(':patientId/invite/resend')
  @HttpCode(HttpStatus.OK)
  @Roles('PROFISSIONAL')
  @Throttle({ default: { limit: 5, ttl: 3600000 } })
  @ApiOperation({
    operationId: 'resendPatientInvite',
    summary: 'Reenvia o convite de ativação de paciente e invalida links anteriores',
  })
  @ApiOkResponse({ type: PatientInviteActionResponseDto })
  async resendInvite(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Param('patientId', new ParseUUIDPipe()) patientId: string,
  ): Promise<PatientInviteActionResponse> {
    if (!actor) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }
    const { inviteSent } = await this.invitesService.resendInvite(actor, patientId);
    const list = await this.patientsService.listPatients(actor);
    const patient = list.items.find((p) => p.id === patientId);
    if (!patient) {
      throw new BadRequestException('Paciente não encontrado após reenvio.');
    }
    return { patient, inviteSent };
  }
}
