import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Put,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ZodValidationPipe } from 'nestjs-zod';
import {
  AssignPatientPlanGamesRequestSchema,
  UpsertAdminGameLevelRequestSchema,
  UpsertAdminGameRequestSchema,
  type AssignPatientPlanGamesRequest,
  type GameCatalogItem,
  type UpsertAdminGameLevelRequest,
  type UpsertAdminGameRequest,
} from '@fono/shared';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { SessionReadyGuard } from '../auth/guards/session-ready.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, type CurrentAuthUser } from '../auth/decorators/current-user.decorator';
import { GamesService } from './games.service';

function createUuidPipe(label: string): ParseUUIDPipe {
  return new ParseUUIDPipe({
    exceptionFactory: () => new BadRequestException(`Identificador de ${label} inválido.`),
  });
}

@Controller('admin')
@UseGuards(FirebaseAuthGuard, SessionReadyGuard, RolesGuard)
export class AdminGamesController {
  constructor(private readonly gamesService: GamesService) {}

  @Post('games')
  @HttpCode(HttpStatus.OK)
  @Roles('ADMIN')
  async upsertGame(
    @Body(new ZodValidationPipe(UpsertAdminGameRequestSchema)) body: UpsertAdminGameRequest,
  ): Promise<GameCatalogItem> {
    return this.gamesService.upsertAdminGame(body);
  }

  @Put('games/:gameId/levels/:levelNumber')
  @HttpCode(HttpStatus.OK)
  @Roles('ADMIN')
  async upsertGameLevel(
    @Param('gameId', createUuidPipe('jogo')) gameId: string,
    @Param('levelNumber', ParseIntPipe) levelNumber: number,
    @Body(new ZodValidationPipe(UpsertAdminGameLevelRequestSchema)) body: UpsertAdminGameLevelRequest,
  ) {
    return this.gamesService.upsertAdminGameLevel(gameId, levelNumber, body);
  }

  @Post('plans/:planId/games')
  @HttpCode(HttpStatus.OK)
  @Roles('ADMIN', 'PROFISSIONAL')
  async assignPlanGames(
    @CurrentUser() actor: CurrentAuthUser | undefined,
    @Param('planId', createUuidPipe('plano')) planId: string,
    @Body(new ZodValidationPipe(AssignPatientPlanGamesRequestSchema))
    body: AssignPatientPlanGamesRequest,
  ): Promise<{ planId: string; releasedGameIds: string[] }> {
    if (!actor) throw new UnauthorizedException('Sessão inválida ou expirada.');
    return this.gamesService.assignPlanGames(actor, planId, body);
  }
}
