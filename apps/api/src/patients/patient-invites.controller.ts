import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  AcceptPatientInviteRequestSchema,
  type AcceptPatientInviteResponse,
  type ValidatePatientInviteResponse,
} from '@fono/shared';
import { PatientInvitesService } from './patient-invites.service';

@ApiTags('Patient Invites')
@Controller('patient-invites')
export class PatientInvitesController {
  constructor(private readonly invitesService: PatientInvitesService) {}

  @Get('validate')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async validate(@Query('token') token = ''): Promise<ValidatePatientInviteResponse> {
    return this.invitesService.validateInviteToken(token);
  }

  @Post('accept')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async accept(@Body() rawBody: unknown): Promise<AcceptPatientInviteResponse> {
    const parsed = AcceptPatientInviteRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Dados de ativação inválidos.',
      });
    }
    return this.invitesService.acceptInvite(parsed.data);
  }
}
