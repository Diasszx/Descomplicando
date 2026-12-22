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
  CreatePatientRequestSchema,
  UpdatePatientRequestSchema,
  type ClinicalPatientsContextResponse,
  type CreatePatientRequest,
  type CreatePatientResponse,
  type PatientsListResponse,
  type UpdatePatientRequest,
  type UpdatePatientResponse,
} from '@fono/shared';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { SessionReadyGuard } from '../auth/guards/session-ready.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, type CurrentAuthUser } from '../auth/decorators/current-user.decorator';
import {
  CreatePatientRequestDto,
  CreatePatientResponseDto,
  PatientsListResponseDto,
  UpdatePatientRequestDto,
  UpdatePatientResponseDto,
} from '../openapi/dto/api.dto';
import { PatientsService } from './patients.service';

@ApiTags('patients')
@ApiBearerAuth('bearer')
@Controller('patients')
@UseGuards(FirebaseAuthGuard, SessionReadyGuard, RolesGuard)
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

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
}
