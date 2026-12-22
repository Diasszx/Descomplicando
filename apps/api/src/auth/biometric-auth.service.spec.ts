import { generateKeyPairSync, sign } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { BiometricAuthService } from './biometric-auth.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { FirebaseAdminService } from './firebase-admin.service';
import type { CurrentAuthUser } from './decorators/current-user.decorator';

function createEcdsaP256KeyPair() {
  const { publicKey, privateKey } = generateKeyPairSync('ec', {
    namedCurve: 'prime256v1',
  });
  const publicKeySpki = publicKey
    .export({ type: 'spki', format: 'der' })
    .toString('base64');
  return { publicKeySpki, privateKey };
}

const PACIENTE_ACTOR: CurrentAuthUser = {
  id: '11111111-1111-4111-8111-111111111111',
  firebaseUid: 'fb-uid-paciente',
  email: 'paciente@gmail.com',
  name: 'Maria Clara',
  role: 'PACIENTE',
  status: 'ACTIVE',
  emailVerified: true,
  mustChangePassword: false,
  mfaRequired: false,
  mfaEnabled: false,
  mfaVerifiedForCurrentLogin: false,
  nextStep: 'READY',
  lastLoginAt: null,
  firebaseAuthTime: 1700000000,
};

describe('BiometricAuthService', () => {
  let service: BiometricAuthService;
  let prismaMock: {
    userBiometricCredential: {
      create: jest.Mock;
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      update: jest.Mock;
    };
    userBiometricChallenge: {
      create: jest.Mock;
      findFirst: jest.Mock;
      updateMany: jest.Mock;
    };
    user: {
      update: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let firebaseMock: { createCustomToken: jest.Mock };

  beforeEach(() => {
    prismaMock = {
      userBiometricCredential: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      userBiometricChallenge: {
        create: jest.fn(),
        findFirst: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      user: {
        update: jest.fn().mockResolvedValue({}),
      },
      $transaction: jest.fn().mockResolvedValue([]),
    };

    firebaseMock = {
      createCustomToken: jest.fn().mockResolvedValue('firebase-custom-token-valid-1234567890'),
    };

    service = new BiometricAuthService(
      prismaMock as unknown as PrismaService,
      firebaseMock as unknown as FirebaseAdminService,
    );
  });

  it('registra chave pública ECDSA P-256 válida para PACIENTE', async () => {
    const { publicKeySpki } = createEcdsaP256KeyPair();
    const now = new Date('2026-12-22T18:00:00.000Z');
    prismaMock.userBiometricCredential.create.mockResolvedValue({
      id: '22222222-2222-4222-8222-222222222222',
      userId: PACIENTE_ACTOR.id,
      publicKeySpki,
      deviceLabel: 'Pixel 8',
      platform: 'ANDROID',
      status: 'ACTIVE',
      createdAt: now,
      lastUsedAt: null,
    });

    const result = await service.registerCredential(PACIENTE_ACTOR, {
      publicKeySpki,
      deviceLabel: 'Pixel 8',
      platform: 'ANDROID',
    });

    expect(result.credentialId).toBe('22222222-2222-4222-8222-222222222222');
    expect(result.status).toBe('ACTIVE');
  });

  it('rejeita registro de PROFISSIONAL com 403 e chave pública corrompida com 400', async () => {
    const { publicKeySpki } = createEcdsaP256KeyPair();

    await expect(
      service.registerCredential(
        { ...PACIENTE_ACTOR, role: 'PROFISSIONAL' },
        { publicKeySpki, deviceLabel: 'iPhone', platform: 'IOS' },
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);

    await expect(
      service.registerCredential(PACIENTE_ACTOR, {
        publicKeySpki: 'A'.repeat(88),
        deviceLabel: 'Pixel',
        platform: 'ANDROID',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('valida assinatura ECDSA P-256 (IEEE P1363) real e emite Firebase Custom Token', async () => {
    const { publicKeySpki, privateKey } = createEcdsaP256KeyPair();
    const challenge = 'random-challenge-nonce-32-bytes-test';
    const signature = sign(
      'sha256',
      Buffer.from(challenge, 'utf8'),
      { key: privateKey, dsaEncoding: 'ieee-p1363' },
    ).toString('base64');

    prismaMock.userBiometricChallenge.findFirst.mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333333',
      credentialId: '22222222-2222-4222-8222-222222222222',
      challenge,
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: null,
      credential: {
        id: '22222222-2222-4222-8222-222222222222',
        publicKeySpki,
        status: 'ACTIVE',
        revokedAt: null,
        user: {
          id: PACIENTE_ACTOR.id,
          firebaseUid: PACIENTE_ACTOR.firebaseUid,
          name: PACIENTE_ACTOR.name,
          email: PACIENTE_ACTOR.email,
          emailVerified: true,
          role: 'PACIENTE',
          status: 'ACTIVE',
          mustChangePassword: false,
          mfaEnabled: false,
          deletedAt: null,
          lastLoginAt: null,
        },
      },
    });

    const response = await service.verifyChallenge({
      credentialId: '22222222-2222-4222-8222-222222222222',
      challengeId: '33333333-3333-4333-8333-333333333333',
      signature,
    });

    expect(response.customToken).toBe('firebase-custom-token-valid-1234567890');
    expect(response.session.user.email).toBe('paciente@gmail.com');
    expect(firebaseMock.createCustomToken).toHaveBeenCalledWith('fb-uid-paciente');
  });

  it('bloqueia replay quando desafio já foi consumido atomicamente', async () => {
    prismaMock.userBiometricChallenge.findFirst.mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333333',
      credentialId: '22222222-2222-4222-8222-222222222222',
      challenge: 'nonce',
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: null,
      credential: { status: 'ACTIVE', revokedAt: null, user: { status: 'ACTIVE' } },
    });
    prismaMock.userBiometricChallenge.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.verifyChallenge({
        credentialId: '22222222-2222-4222-8222-222222222222',
        challengeId: '33333333-3333-4333-8333-333333333333',
        signature: 'A'.repeat(88),
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('valida assinatura Ed25519 real e emite Firebase Custom Token', async () => {
    const { publicKey, privateKey } = generateKeyPairSync('ed25519');
    const publicKeySpki = publicKey
      .export({ type: 'spki', format: 'der' })
      .toString('base64');
    const challenge = 'ed25519-random-challenge-nonce-test';
    const signature = sign(null, Buffer.from(challenge, 'utf8'), privateKey).toString('base64');

    prismaMock.userBiometricChallenge.findFirst.mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333334',
      credentialId: '22222222-2222-4222-8222-222222222222',
      challenge,
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: null,
      credential: {
        id: '22222222-2222-4222-8222-222222222222',
        publicKeySpki,
        status: 'ACTIVE',
        revokedAt: null,
        user: {
          id: PACIENTE_ACTOR.id,
          firebaseUid: PACIENTE_ACTOR.firebaseUid,
          name: PACIENTE_ACTOR.name,
          email: PACIENTE_ACTOR.email,
          emailVerified: true,
          role: 'PACIENTE',
          status: 'ACTIVE',
          mustChangePassword: false,
          mfaEnabled: false,
          deletedAt: null,
          lastLoginAt: null,
        },
      },
    });

    const response = await service.verifyChallenge({
      credentialId: '22222222-2222-4222-8222-222222222222',
      challengeId: '33333333-3333-4333-8333-333333333334',
      signature,
    });

    expect(response.customToken).toBe('firebase-custom-token-valid-1234567890');
  });

  it('impede IDOR ao revogar credencial de outro usuário (404)', async () => {
    prismaMock.userBiometricCredential.findFirst.mockResolvedValue(null);

    await expect(
      service.revokeCredential(PACIENTE_ACTOR, '99999999-9999-4999-8999-999999999999'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
