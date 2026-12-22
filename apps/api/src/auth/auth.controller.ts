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
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiBody, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ZodValidationPipe } from 'nestjs-zod';
import {
  CreateBiometricChallengeRequestSchema,
  RegisterBiometricCredentialRequestSchema,
  SyncAuthRequestSchema,
  TotpCodeSchema,
  VerifyBiometricChallengeRequestSchema,
  type AdminResetMfaResponse,
  type AuthSessionResponse,
  type BiometricCredentialResponse,
  type CreateBiometricChallengeRequest,
  type CreateBiometricChallengeResponse,
  type MfaSetupResponse,
  type RegisterBiometricCredentialRequest,
  type RevokeBiometricCredentialResponse,
  type SyncAuthRequest,
  type TotpCodeInput,
  type VerifyBiometricChallengeRequest,
  type VerifyBiometricChallengeResponse,
} from '@fono/shared';
import { AuthService } from './auth.service';
import { BiometricAuthService } from './biometric-auth.service';
import type { VerifiedFirebaseToken } from './firebase-admin.service';
import { FirebaseAuthGuard } from './guards/firebase-auth.guard';
import { SessionReadyGuard } from './guards/session-ready.guard';
import { RolesGuard } from './guards/roles.guard';
import { AllowPendingSession } from './decorators/allow-pending-session.decorator';
import { AllowUnlinkedSync } from './decorators/allow-unlinked-sync.decorator';
import { Roles } from './decorators/roles.decorator';
import {
  CurrentUser,
  FirebaseToken,
  type CurrentAuthUser,
} from './decorators/current-user.decorator';
import {
  AuthSessionResponseDto,
  BiometricCredentialResponseDto,
  CreateBiometricChallengeRequestDto,
  CreateBiometricChallengeResponseDto,
  MfaSetupResponseDto,
  RegisterBiometricCredentialRequestDto,
  RevokeBiometricCredentialResponseDto,
  SyncAuthRequestDto,
  VerifyBiometricChallengeRequestDto,
  VerifyBiometricChallengeResponseDto,
} from '../openapi/dto/api.dto';

@ApiTags('auth')
@ApiBearerAuth('bearer')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly biometricAuthService: BiometricAuthService,
  ) {}

  @Post('sync')
  @HttpCode(HttpStatus.OK)
  @UseGuards(FirebaseAuthGuard)
  @AllowUnlinkedSync()
  @AllowPendingSession()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ operationId: 'syncAuth', summary: 'Sincroniza usuário Firebase com o PostgreSQL' })
  @ApiBody({ type: SyncAuthRequestDto })
  @ApiOkResponse({ type: AuthSessionResponseDto })
  async sync(
    @FirebaseToken() firebaseToken: VerifiedFirebaseToken | undefined,
    @Body(new ZodValidationPipe(SyncAuthRequestSchema)) body: SyncAuthRequest,
  ): Promise<AuthSessionResponse> {
    if (!firebaseToken) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'INVALID_TOKEN',
        message: 'Sessão inválida ou expirada. Faça login novamente.',
      });
    }
    return this.authService.syncUser(firebaseToken, body);
  }

  @Get('me')
  @UseGuards(FirebaseAuthGuard)
  @AllowPendingSession()
  @ApiOperation({ operationId: 'getAuthMe', summary: 'Retorna sessão e perfil atual do usuário' })
  @ApiOkResponse({ type: AuthSessionResponseDto })
  async me(@CurrentUser() user: CurrentAuthUser | undefined): Promise<AuthSessionResponse> {
    if (!user) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'INVALID_TOKEN',
        message: 'Sessão inválida ou expirada. Faça login novamente.',
      });
    }
    return this.authService.getSession(user);
  }

  @Post('password-changed')
  @HttpCode(HttpStatus.OK)
  @UseGuards(FirebaseAuthGuard)
  @AllowPendingSession()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ operationId: 'confirmPasswordChanged', summary: 'Confirma troca de senha obrigatória' })
  @ApiOkResponse({ type: AuthSessionResponseDto })
  async confirmPasswordChanged(
    @CurrentUser() user: CurrentAuthUser | undefined,
  ): Promise<AuthSessionResponse> {
    if (!user) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'INVALID_TOKEN',
        message: 'Sessão inválida ou expirada. Faça login novamente.',
      });
    }
    return this.authService.confirmPasswordChanged(user);
  }

  @Post('mfa/setup')
  @HttpCode(HttpStatus.OK)
  @UseGuards(FirebaseAuthGuard)
  @AllowPendingSession()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ operationId: 'setupMfa', summary: 'Inicia configuração de MFA TOTP' })
  @ApiOkResponse({ type: MfaSetupResponseDto })
  async setupMfa(@CurrentUser() user: CurrentAuthUser | undefined): Promise<MfaSetupResponse> {
    if (!user) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'INVALID_TOKEN',
        message: 'Sessão inválida ou expirada. Faça login novamente.',
      });
    }
    return this.authService.setupMfa(user);
  }

  @Post('mfa/verify')
  @HttpCode(HttpStatus.OK)
  @UseGuards(FirebaseAuthGuard)
  @AllowPendingSession()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async verifyMfa(
    @CurrentUser() user: CurrentAuthUser | undefined,
    @Body(new ZodValidationPipe(TotpCodeSchema)) body: TotpCodeInput,
  ): Promise<AuthSessionResponse> {
    if (!user) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'INVALID_TOKEN',
        message: 'Sessão inválida ou expirada. Faça login novamente.',
      });
    }
    return this.authService.verifyMfa(user, body);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(FirebaseAuthGuard)
  @AllowPendingSession()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async logout(@CurrentUser() user: CurrentAuthUser | undefined): Promise<void> {
    if (!user) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'INVALID_TOKEN',
        message: 'Sessão inválida ou expirada. Faça login novamente.',
      });
    }
    await this.authService.logout(user);
  }

  @Post('admin/users/:userId/mfa/reset')
  @HttpCode(HttpStatus.OK)
  @UseGuards(FirebaseAuthGuard, SessionReadyGuard, RolesGuard)
  @Roles('ADMIN')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async adminResetMfa(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Param(
      'userId',
      new ParseUUIDPipe({
        exceptionFactory: () =>
          new BadRequestException({
            statusCode: 400,
            message: 'Identificador de usuário inválido.',
          }),
      }),
    )
    targetUserId: string,
  ): Promise<AdminResetMfaResponse> {
    if (!actor) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'INVALID_TOKEN',
        message: 'Sessão inválida ou expirada. Faça login novamente.',
      });
    }
    return this.authService.adminResetUserMfa(actor, targetUserId);
  }

  @Post('biometric/register')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(FirebaseAuthGuard, RolesGuard)
  @Roles('PACIENTE', 'AUTONOMO')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    operationId: 'registerBiometricCredential',
    summary: 'Registra chave pública ECDSA P-256 para acesso biométrico no dispositivo',
  })
  @ApiBody({ type: RegisterBiometricCredentialRequestDto })
  @ApiCreatedResponse({ type: BiometricCredentialResponseDto })
  async registerBiometricCredential(
    @CurrentUser() user: CurrentAuthUser | undefined,
    @Body(new ZodValidationPipe(RegisterBiometricCredentialRequestSchema))
    body: RegisterBiometricCredentialRequest,
  ): Promise<BiometricCredentialResponse> {
    if (!user) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'INVALID_TOKEN',
        message: 'Sessão inválida ou expirada. Faça login novamente.',
      });
    }
    return this.biometricAuthService.registerCredential(user, body);
  }

  @Post('biometric/challenge')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    operationId: 'createBiometricChallenge',
    summary: 'Gera desafio criptográfico efêmero para autenticação biométrica',
  })
  @ApiBody({ type: CreateBiometricChallengeRequestDto })
  @ApiOkResponse({ type: CreateBiometricChallengeResponseDto })
  async createBiometricChallenge(
    @Body(new ZodValidationPipe(CreateBiometricChallengeRequestSchema))
    body: CreateBiometricChallengeRequest,
  ): Promise<CreateBiometricChallengeResponse> {
    return this.biometricAuthService.createChallenge(body);
  }

  @Post('biometric/verify')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    operationId: 'verifyBiometricChallenge',
    summary: 'Verifica assinatura ECDSA P-256 do desafio biométrico e emite Firebase Custom Token',
  })
  @ApiBody({ type: VerifyBiometricChallengeRequestDto })
  @ApiOkResponse({ type: VerifyBiometricChallengeResponseDto })
  async verifyBiometricChallenge(
    @Body(new ZodValidationPipe(VerifyBiometricChallengeRequestSchema))
    body: VerifyBiometricChallengeRequest,
  ): Promise<VerifyBiometricChallengeResponse> {
    return this.biometricAuthService.verifyChallenge(body);
  }

  @Delete('biometric/credentials/:credentialId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(FirebaseAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    operationId: 'revokeBiometricCredential',
    summary: 'Revoga uma credencial biométrica do usuário autenticado',
  })
  @ApiOkResponse({ type: RevokeBiometricCredentialResponseDto })
  async revokeBiometricCredential(
    @CurrentUser() user: CurrentAuthUser | undefined,
    @Param(
      'credentialId',
      new ParseUUIDPipe({
        exceptionFactory: () =>
          new BadRequestException({
            statusCode: 400,
            message: 'Identificador de credencial biométrica inválido.',
          }),
      }),
    )
    credentialId: string,
  ): Promise<RevokeBiometricCredentialResponse> {
    if (!user) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'INVALID_TOKEN',
        message: 'Sessão inválida ou expirada. Faça login novamente.',
      });
    }
    return this.biometricAuthService.revokeCredential(user, credentialId);
  }
}
