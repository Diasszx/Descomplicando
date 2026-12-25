import { createPublicKey, randomBytes, verify, type KeyObject } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type {
  BiometricCredentialResponse,
  CreateBiometricChallengeRequest,
  CreateBiometricChallengeResponse,
  RegisterBiometricCredentialRequest,
  RevokeBiometricCredentialResponse,
  VerifyBiometricChallengeRequest,
  VerifyBiometricChallengeResponse,
} from '@fono/shared';
import { PrismaService } from '../prisma/prisma.service';
import { StructuredLoggerService } from '../common/logger/structured-logger.service';
import { FirebaseAdminService } from './firebase-admin.service';
import { buildAuthSessionResponse } from './auth-state.helper';
import type { CurrentAuthUser } from './decorators/current-user.decorator';

const CHALLENGE_TTL_MS = 2 * 60 * 1000; // 2 minutos
const ALLOWED_BIOMETRIC_ROLES = new Set<string>([
  'PACIENTE',
  'AUTONOMO',
  'PROFISSIONAL',
]);

@Injectable()
export class BiometricAuthService {
  private readonly logger = new StructuredLoggerService();

  constructor(
    private readonly prisma: PrismaService,
    private readonly firebaseAdminService: FirebaseAdminService,
  ) {}

  private parseAndValidatePublicKey(publicKeySpkiBase64: string): KeyObject {
    try {
      const derBuffer = Buffer.from(publicKeySpkiBase64, 'base64');
      if (derBuffer.length < 32) {
        throw new Error('SPKI buffer too short');
      }
      const keyObject = createPublicKey({
        key: derBuffer,
        format: 'der',
        type: 'spki',
      });
      const isEd25519 = keyObject.asymmetricKeyType === 'ed25519';
      const isEcdsaP256 =
        keyObject.asymmetricKeyType === 'ec' &&
        keyObject.asymmetricKeyDetails?.namedCurve === 'prime256v1';
      if (!isEd25519 && !isEcdsaP256) {
        throw new Error('Unsupported key type');
      }
      return keyObject;
    } catch {
      throw new BadRequestException({
        statusCode: 400,
        code: 'INVALID_BIOMETRIC_PUBLIC_KEY',
        message: 'Chave pública biométrica inválida. Utilize Ed25519 ou ECDSA P-256 em formato SPKI.',
      });
    }
  }

  async registerCredential(
    actor: CurrentAuthUser,
    payload: RegisterBiometricCredentialRequest,
  ): Promise<BiometricCredentialResponse> {
    if (!ALLOWED_BIOMETRIC_ROLES.has(actor.role)) {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'BIOMETRIC_ROLE_NOT_ALLOWED',
        message: 'Acesso biométrico mobile não disponível para contas administrativas.',
      });
    }

    this.parseAndValidatePublicKey(payload.publicKeySpki);

    const created = await this.prisma.userBiometricCredential.create({
      data: {
        userId: actor.id,
        publicKeySpki: payload.publicKeySpki,
        deviceLabel: payload.deviceLabel,
        platform: payload.platform,
        status: 'ACTIVE',
      },
    });

    this.logger.log(
      {
        event: 'biometric_credential_registered',
        userId: actor.id,
        credentialId: created.id,
        platform: created.platform,
      },
      'BiometricAuthService',
    );

    return {
      credentialId: created.id,
      deviceLabel: created.deviceLabel,
      platform: created.platform as 'ANDROID' | 'IOS',
      status: created.status,
      createdAt: created.createdAt.toISOString(),
      lastUsedAt: created.lastUsedAt ? created.lastUsedAt.toISOString() : null,
    };
  }

  async createChallenge(
    payload: CreateBiometricChallengeRequest,
  ): Promise<CreateBiometricChallengeResponse> {
    const credential = await this.prisma.userBiometricCredential.findUnique({
      where: { id: payload.credentialId },
      include: { user: true },
    });

    if (
      !credential ||
      credential.status !== 'ACTIVE' ||
      credential.revokedAt !== null ||
      credential.user.status !== 'ACTIVE' ||
      credential.user.deletedAt !== null ||
      !ALLOWED_BIOMETRIC_ROLES.has(credential.user.role)
    ) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'BIOMETRIC_CREDENTIAL_INVALID',
        message: 'Credencial biométrica inválida ou revogada. Faça login novamente.',
      });
    }

    const challenge = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS);

    const created = await this.prisma.userBiometricChallenge.create({
      data: {
        credentialId: credential.id,
        challenge,
        expiresAt,
      },
    });

    return {
      challengeId: created.id,
      challenge: created.challenge,
      expiresAt: created.expiresAt.toISOString(),
    };
  }

  async verifyChallenge(
    payload: VerifyBiometricChallengeRequest,
  ): Promise<VerifyBiometricChallengeResponse> {
    const now = new Date();

    const challengeRecord = await this.prisma.userBiometricChallenge.findFirst({
      where: {
        id: payload.challengeId,
        credentialId: payload.credentialId,
      },
      include: {
        credential: {
          include: { user: true },
        },
      },
    });

    if (!challengeRecord || challengeRecord.usedAt !== null || challengeRecord.expiresAt <= now) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'BIOMETRIC_CHALLENGE_EXPIRED',
        message: 'Desafio biométrico expirado ou já utilizado. Tente novamente.',
      });
    }

    // Consumo atômico do desafio (proteção anti-replay contra chamadas concorrentes)
    const consumed = await this.prisma.userBiometricChallenge.updateMany({
      where: {
        id: challengeRecord.id,
        usedAt: null,
      },
      data: { usedAt: now },
    });

    if (consumed.count !== 1) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'BIOMETRIC_CHALLENGE_EXPIRED',
        message: 'Desafio biométrico já utilizado. Tente novamente.',
      });
    }

    const { credential } = challengeRecord;
    const { user } = credential;

    if (credential.status !== 'ACTIVE' || credential.revokedAt !== null) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'BIOMETRIC_CREDENTIAL_INVALID',
        message: 'Acesso biométrico revogado. Faça login novamente.',
      });
    }

    if (user.status !== 'ACTIVE' || user.deletedAt !== null || !user.firebaseUid) {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'ACCOUNT_INACTIVE',
        message: 'Esta conta está inativa ou foi desativada. Entre em contato com o suporte.',
      });
    }

    if (!ALLOWED_BIOMETRIC_ROLES.has(user.role)) {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'BIOMETRIC_ROLE_NOT_ALLOWED',
        message: 'Este perfil deve acessar exclusivamente pela plataforma web.',
      });
    }

    const publicKey = this.parseAndValidatePublicKey(credential.publicKeySpki);
    const signatureBuffer = Buffer.from(payload.signature, 'base64');
    const challengeBuffer = Buffer.from(challengeRecord.challenge, 'utf8');

    const isValid =
      publicKey.asymmetricKeyType === 'ed25519'
        ? verify(null, challengeBuffer, publicKey, signatureBuffer)
        : verify(
            'sha256',
            challengeBuffer,
            { key: publicKey, dsaEncoding: 'ieee-p1363' },
            signatureBuffer,
          ) ||
          verify(
            'sha256',
            challengeBuffer,
            { key: publicKey, dsaEncoding: 'der' },
            signatureBuffer,
          );

    if (!isValid) {
      this.logger.warn(
        {
          event: 'biometric_signature_invalid',
          userId: user.id,
          credentialId: credential.id,
        },
        'BiometricAuthService',
      );
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'BIOMETRIC_VERIFICATION_FAILED',
        message: 'Falha na verificação biométrica. Faça login com Google ou e-mail e senha.',
      });
    }

    await this.prisma.$transaction([
      this.prisma.userBiometricCredential.update({
        where: { id: credential.id },
        data: { lastUsedAt: now },
      }),
      this.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: now },
      }),
    ]);

    const customToken = await this.firebaseAdminService.createCustomToken(user.firebaseUid);
    const session = buildAuthSessionResponse(
      { ...user, lastLoginAt: now },
      false,
    );

    this.logger.log(
      {
        event: 'biometric_login_succeeded',
        userId: user.id,
        credentialId: credential.id,
      },
      'BiometricAuthService',
    );

    return {
      customToken,
      session,
    };
  }

  async revokeCredential(
    actor: CurrentAuthUser,
    credentialId: string,
  ): Promise<RevokeBiometricCredentialResponse> {
    const existing = await this.prisma.userBiometricCredential.findFirst({
      where: {
        id: credentialId,
        userId: actor.id,
      },
    });

    if (!existing) {
      throw new NotFoundException({
        statusCode: 404,
        code: 'BIOMETRIC_CREDENTIAL_NOT_FOUND',
        message: 'Credencial biométrica não encontrada.',
      });
    }

    if (existing.status !== 'REVOKED') {
      await this.prisma.userBiometricCredential.update({
        where: { id: existing.id },
        data: {
          status: 'REVOKED',
          revokedAt: new Date(),
        },
      });
    }

    this.logger.log(
      {
        event: 'biometric_credential_revoked',
        userId: actor.id,
        credentialId: existing.id,
      },
      'BiometricAuthService',
    );

    return { revoked: true };
  }
}
