import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { OAuthClientsService } from './oauth-clients.service';
import { OAuthConsentController } from './oauth-consent.controller';
import { OAuthController } from './oauth.controller';
import { OAuthTokensService } from './oauth-tokens.service';
import { WellKnownController } from './well-known.controller';

@Module({
  imports: [AuthModule],
  controllers: [WellKnownController, OAuthController, OAuthConsentController],
  providers: [OAuthClientsService, OAuthTokensService],
  exports: [OAuthClientsService, OAuthTokensService],
})
export class OAuthModule {}
