import { Controller, Get, UnauthorizedException, UseGuards } from '@nestjs/common';
import type { ClinicalPatientsContextResponse } from '@fono/shared';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { SessionReadyGuard } from '../auth/guards/session-ready.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, type CurrentAuthUser } from '../auth/decorators/current-user.decorator';
import { PatientsService } from './patients.service';

@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get('context-options')
  @UseGuards(FirebaseAuthGuard, SessionReadyGuard, RolesGuard)
  @Roles('PROFISSIONAL')
  async listContextOptions(
    @CurrentUser() actor: CurrentAuthUser | undefined,
  ): Promise<ClinicalPatientsContextResponse> {
    if (!actor) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }
    return this.patientsService.listContextOptions(actor);
  }
}
