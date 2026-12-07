import { ForbiddenException, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { GamesController } from './games.controller';
import { AdminGamesController } from './admin-games.controller';
import { GamesService } from './games.service';
import { GameSessionsService } from './game-sessions.service';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { SessionReadyGuard } from '../auth/guards/session-ready.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { AuthenticatedRequest, CurrentAuthUser } from '../auth/decorators/current-user.decorator';

const makeUser = (role: CurrentAuthUser['role']): CurrentAuthUser => ({
  id: '11111111-1111-1111-1111-111111111111',
  firebaseUid: 'fb-uid-1',
  name: 'Usuário HTTP',
  email: 'http@fonogames.local',
  emailVerified: true,
  role,
  status: 'ACTIVE',
  mustChangePassword: false,
  mfaRequired: false,
  mfaEnabled: false,
  mfaVerifiedForCurrentLogin: false,
  firebaseAuthTime: 1700000000,
  nextStep: 'READY',
  lastLoginAt: null,
});

describe('Games HTTP Security (Supertest)', () => {
  let app: INestApplication;
  let activeRole: CurrentAuthUser['role'] = 'PACIENTE';

  const gamesServiceMock = {
    listCatalog: jest.fn().mockResolvedValue({ items: [] }),
    getGameBySlug: jest.fn().mockRejectedValue(
      new ForbiddenException('Este jogo não está liberado no seu plano terapêutico ativo.'),
    ),
    upsertAdminGame: jest.fn(),
    upsertAdminGameLevel: jest.fn(),
    assignPlanGames: jest.fn(),
  };

  const gameSessionsServiceMock = {
    startSession: jest.fn().mockRejectedValue(
      new ForbiddenException('Paciente não pertence à sua carteira ativa.'),
    ),
    recordAttempt: jest.fn(),
    finishSession: jest.fn(),
    listHistory: jest.fn().mockResolvedValue({ items: [] }),
    getSessionDetail: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [GamesController, AdminGamesController],
      providers: [
        { provide: GamesService, useValue: gamesServiceMock },
        { provide: GameSessionsService, useValue: gameSessionsServiceMock },
        RolesGuard,
      ],
    })
      .overrideGuard(FirebaseAuthGuard)
      .useValue({
        canActivate: (context: { switchToHttp: () => { getRequest: () => AuthenticatedRequest } }) => {
          const req = context.switchToHttp().getRequest();
          req.authUser = makeUser(activeRole);
          return true;
        },
      })
      .overrideGuard(SessionReadyGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('deve retornar 403 Forbidden quando PACIENTE tenta acessar endpoint administrativo POST /admin/games', async () => {
    activeRole = 'PACIENTE';
    await request(app.getHttpServer())
      .post('/admin/games')
      .send({
        slug: 'associacao-som-imagem',
        name: 'Associação Som-Imagem',
        categoryLabel: 'Linguagem',
        mechanicType: 'ASSOCIACAO',
      })
      .expect(403);
  });

  it('deve retornar 403 Forbidden quando PACIENTE tenta abrir jogo não liberado em GET /games/:slug', async () => {
    activeRole = 'PACIENTE';
    await request(app.getHttpServer()).get('/games/associacao-som-imagem').expect(403);
  });

  it('deve retornar 403 Forbidden quando PROFISSIONAL tenta iniciar sessão para paciente de outra carteira (anti-IDOR)', async () => {
    activeRole = 'PROFISSIONAL';
    await request(app.getHttpServer())
      .post('/games/sessions')
      .send({
        gameId: '22222222-2222-2222-2222-222222222222',
        levelId: '33333333-3333-3333-3333-333333333331',
        patientId: '99999999-9999-9999-9999-999999999999',
      })
      .expect(403);
  });
});
