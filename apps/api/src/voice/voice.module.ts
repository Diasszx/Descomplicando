import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { VoiceTmfController } from './voice-tmf.controller';
import { VoiceTmfService } from './voice-tmf.service';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [VoiceTmfController],
  providers: [VoiceTmfService],
  exports: [VoiceTmfService],
})
export class VoiceModule {}
