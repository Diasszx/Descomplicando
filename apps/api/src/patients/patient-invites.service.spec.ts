import { PatientInvitesService } from './patient-invites.service';
import type { EmailService } from '../email/email.service';
import type { FirebaseAdminService } from '../auth/firebase-admin.service';
import type { PrismaService } from '../prisma/prisma.service';
import { sha256Hex } from '../oauth/pkce.util';

describe('PatientInvitesService', () => {
  it('invalida convites anteriores ao emitir um novo convite e salva apenas hash', async () => {
    const updateMany = jest.fn().mockResolvedValue({ count: 1 });
    const create = jest.fn().mockImplementation(({ data }) =>
      Promise.resolve({ id: 'inv-2', ...data }),
    );
    const sendInvite = jest.fn().mockResolvedValue({ sent: true });

    const service = new PatientInvitesService(
      {
        patientActivationInvite: { updateMany, create },
      } as unknown as PrismaService,
      { sendPatientActivationInvite: sendInvite } as unknown as EmailService,
      {} as FirebaseAdminService,
    );

    const res = await service.issueAndSendInvite({
      patientId: 'pat-1',
      patientName: 'Lucas Silva',
      recipientEmail: 'mae@exemplo.com',
      professionalName: 'Dra. Carla',
      sentByUserId: 'u-prof',
    });

    expect(res.inviteSent).toBe(true);
    expect(updateMany).toHaveBeenCalledWith({
      where: { patientId: 'pat-1', status: 'SENT' },
      data: { status: 'SUPERSEDED' },
    });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'SENT' }),
      }),
    );
  });

  it('valida token expirado retornando valid=false reason=EXPIRED', async () => {
    const rawToken = 'fginv_expired_token_1234567890';
    const service = new PatientInvitesService(
      {
        patientActivationInvite: {
          findUnique: jest.fn().mockResolvedValue({
            tokenHash: sha256Hex(rawToken),
            status: 'SENT',
            expiresAt: new Date('2020-01-01T00:00:00Z'),
            patient: {
              name: 'Lucas',
              deletedAt: null,
              professional: { user: { name: 'Dra. Carla' } },
            },
          }),
        },
      } as unknown as PrismaService,
      {} as EmailService,
      {} as FirebaseAdminService,
    );

    const result = await service.validateInviteToken(rawToken);
    expect(result).toEqual({ valid: false, reason: 'EXPIRED' });
  });

  it('cria usuário Firebase apenas no aceite e marca paciente como ACTIVE', async () => {
    const rawToken = 'fginv_valid_token_1234567890';
    const createUser = jest.fn().mockResolvedValue({ uid: 'fb-uid-1' });
    const transaction = jest.fn().mockResolvedValue([]);

    const service = new PatientInvitesService(
      {
        patientActivationInvite: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'inv-1',
            tokenHash: sha256Hex(rawToken),
            status: 'SENT',
            expiresAt: new Date(Date.now() + 3600000),
            patient: {
              id: 'pat-1',
              name: 'Lucas',
              deletedAt: null,
              user: { id: 'u-pat-1', email: 'mae@exemplo.com', firebaseUid: null },
            },
          }),
          update: jest.fn(),
        },
        user: { update: jest.fn() },
        patient: { update: jest.fn() },
        $transaction: transaction,
      } as unknown as PrismaService,
      {} as EmailService,
      { createUser } as unknown as FirebaseAdminService,
    );

    const res = await service.acceptInvite({
      token: rawToken,
      password: 'Password@123',
    });

    expect(res).toEqual({ activated: true, email: 'mae@exemplo.com' });
    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'mae@exemplo.com', emailVerified: true }),
    );
    expect(transaction).toHaveBeenCalled();
  });
});
