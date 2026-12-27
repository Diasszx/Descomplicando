import { Controller, Get } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { env } from '../config/env';

@ApiExcludeController()
@Controller('.well-known')
export class WellKnownController {
  private buildProtectedResourceMetadata() {
    return {
      resource: `${env.PUBLIC_API_URL}/mcp`,
      authorization_servers: [env.PUBLIC_API_URL],
      scopes_supported: ['fono:read', 'fono:write'],
      bearer_methods_supported: ['header'],
      resource_name: 'FonoGames',
      resource_documentation: `${env.WEB_APP_URL}/ajuda/conectar-ia`,
    };
  }

  @Get('oauth-protected-resource')
  getProtectedResource() {
    return this.buildProtectedResourceMetadata();
  }

  @Get('oauth-protected-resource/mcp')
  getProtectedResourceMcp() {
    return this.buildProtectedResourceMetadata();
  }

  @Get('oauth-authorization-server')
  getAuthorizationServer() {
    const base = env.PUBLIC_API_URL;
    return {
      issuer: base,
      authorization_endpoint: `${base}/oauth/authorize`,
      token_endpoint: `${base}/oauth/token`,
      registration_endpoint: `${base}/oauth/register`,
      revocation_endpoint: `${base}/oauth/revoke`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'],
      scopes_supported: ['fono:read', 'fono:write'],
      client_id_metadata_document_supported: true,
    };
  }
}
