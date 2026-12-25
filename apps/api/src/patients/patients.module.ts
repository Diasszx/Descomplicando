import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PatientInvitesController } from './patient-invites.controller';
import { PatientInvitesService } from './patient-invites.service';
import { PatientsController } from './patients.controller';
import { PatientsService } from './patients.service';

@Module({
  imports: [AuthModule, NotificationsModule],
  controllers: [PatientsController, PatientInvitesController],
  providers: [PatientsService, PatientInvitesService],
  exports: [PatientsService, PatientInvitesService],
})
export class PatientsModule {}
