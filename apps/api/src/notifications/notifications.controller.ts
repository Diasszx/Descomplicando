import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Put,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ZodValidationPipe } from 'nestjs-zod';
import {
  RegisterNotificationDeviceRequestSchema,
  UnregisterNotificationDeviceRequestSchema,
  UpdateNotificationPreferencesRequestSchema,
  type RegisterNotificationDeviceRequest,
  type RegisterNotificationDeviceResponse,
  type UnregisterNotificationDeviceRequest,
  type UpdateNotificationPreferencesRequest,
  type WeeklyGoalProgress,
} from '@fono/shared';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { SessionReadyGuard } from '../auth/guards/session-ready.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, type CurrentAuthUser } from '../auth/decorators/current-user.decorator';
import {
  RegisterNotificationDeviceRequestDto,
  RegisterNotificationDeviceResponseDto,
  UnregisterNotificationDeviceRequestDto,
  UpdateNotificationPreferencesRequestDto,
  WeeklyGoalProgressDto,
} from '../openapi/dto/api.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('notifications')
@ApiBearerAuth('bearer')
@Controller('notifications')
@UseGuards(FirebaseAuthGuard, SessionReadyGuard, RolesGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Put('devices')
  @Roles('PACIENTE', 'AUTONOMO')
  @ApiOperation({
    operationId: 'registerNotificationDevice',
    summary: 'Registra ou atualiza o token FCM do dispositivo autenticado para receber pushes',
  })
  @ApiBody({ type: RegisterNotificationDeviceRequestDto })
  @ApiOkResponse({ type: RegisterNotificationDeviceResponseDto })
  async registerDevice(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Body(new ZodValidationPipe(RegisterNotificationDeviceRequestSchema))
    body: RegisterNotificationDeviceRequest,
  ): Promise<RegisterNotificationDeviceResponse> {
    if (!actor) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }
    return this.notificationsService.registerDevice(actor, body);
  }

  @Delete('devices')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles('PACIENTE', 'AUTONOMO')
  @ApiOperation({
    operationId: 'unregisterNotificationDevice',
    summary: 'Desativa o token FCM do dispositivo ao encerrar sessão (logout)',
  })
  @ApiBody({ type: UnregisterNotificationDeviceRequestDto })
  @ApiNoContentResponse()
  async unregisterDevice(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Body(new ZodValidationPipe(UnregisterNotificationDeviceRequestSchema))
    body: UnregisterNotificationDeviceRequest,
  ): Promise<void> {
    if (!actor) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }
    await this.notificationsService.unregisterDevice(actor, body);
  }

  @Get('weekly-goal/me')
  @Roles('PACIENTE')
  @ApiOperation({
    operationId: 'getMyWeeklyGoalProgress',
    summary: 'Retorna a meta semanal configurada pelo profissional e o progresso atual do paciente',
  })
  @ApiOkResponse({ type: WeeklyGoalProgressDto })
  async getMyWeeklyGoalProgress(
    @CurrentUser() actor: CurrentAuthUser | undefined,
  ): Promise<WeeklyGoalProgress> {
    if (!actor) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }
    return this.notificationsService.getMyWeeklyGoalProgress(actor);
  }

  @Patch('weekly-goal/me/preferences')
  @Roles('PACIENTE')
  @ApiOperation({
    operationId: 'updateMyNotificationPreferences',
    summary: 'Ativa ou desativa o recebimento de lembretes push no app do paciente',
  })
  @ApiBody({ type: UpdateNotificationPreferencesRequestDto })
  @ApiOkResponse({ type: WeeklyGoalProgressDto })
  async updateMyNotificationPreferences(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Body(new ZodValidationPipe(UpdateNotificationPreferencesRequestSchema))
    body: UpdateNotificationPreferencesRequest,
  ): Promise<WeeklyGoalProgress> {
    if (!actor) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }
    return this.notificationsService.updateMyNotificationPreferences(actor, body);
  }
}
