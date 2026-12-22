import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { BiometricAuthService } from './biometric-auth.service';
import { FirebaseAdminService } from './firebase-admin.service';
import { TotpService } from './totp.service';
import { FirebaseAuthGuard } from './guards/firebase-auth.guard';
import { SessionReadyGuard } from './guards/session-ready.guard';
import { RolesGuard } from './guards/roles.guard';

@Global()
@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    BiometricAuthService,
    FirebaseAdminService,
    TotpService,
    FirebaseAuthGuard,
    SessionReadyGuard,
    RolesGuard,
  ],
  exports: [
    AuthService,
    BiometricAuthService,
    FirebaseAdminService,
    TotpService,
    FirebaseAuthGuard,
    SessionReadyGuard,
    RolesGuard,
  ],
})
export class AuthModule {}
