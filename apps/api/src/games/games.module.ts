import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminGamesController } from './admin-games.controller';
import { GameSessionsService } from './game-sessions.service';
import { GamesController } from './games.controller';
import { GamesService } from './games.service';

@Module({
  imports: [AuthModule],
  controllers: [GamesController, AdminGamesController],
  providers: [GamesService, GameSessionsService],
  exports: [GamesService, GameSessionsService],
})
export class GamesModule {}
