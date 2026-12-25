import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import {
  OAuthAuthorizeQuerySchema,
  OAuthRevokeRequestSchema,
  OAuthTokenRequestSchema,
} from '@fono/shared';
import { env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { OAuthClientsService } from './oauth-clients.service';
import { OAuthTokensService } from './oauth-tokens.service';
import { parseRequestedScopes } from './pkce.util';

const AUTH_REQUEST_TTL_MS = 10 * 60 * 1000;

@ApiExcludeController()
@Controller('oauth')
export class OAuthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clientsService: OAuthClientsService,
    private readonly tokensService: OAuthTokensService,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 10, ttl: 3600000 } })
  async registerClient(@Body() body: unknown, @Req() req: Request) {
    const ip = req.ip ?? req.socket?.remoteAddress;
    return this.clientsService.registerDynamicClient(body, ip);
  }

  @Get('authorize')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  async authorize(
    @Query() query: Record<string, string | undefined>,
    @Res() res: Response,
  ): Promise<void> {
    const clientId = typeof query.client_id === 'string' ? query.client_id.trim() : '';
    const redirectUri = typeof query.redirect_uri === 'string' ? query.redirect_uri.trim() : '';

    if (!clientId || !redirectUri) {
      res
        .status(HttpStatus.BAD_REQUEST)
        .type('text/plain')
        .send('Parâmetros client_id e redirect_uri são obrigatórios.');
      return;
    }

    const client = await this.clientsService.resolveClient(clientId);
    if (!client) {
      res
        .status(HttpStatus.BAD_REQUEST)
        .type('text/plain')
        .send('Cliente de IA desconhecido ou inválido.');
      return;
    }

    if (!client.redirectUris.includes(redirectUri)) {
      res
        .status(HttpStatus.BAD_REQUEST)
        .type('text/plain')
        .send('redirect_uri não autorizado para este cliente.');
      return;
    }

    const redirectError = (error: string, description: string) => {
      const target = new URL(redirectUri);
      target.searchParams.set('error', error);
      target.searchParams.set('error_description', description);
      if (query.state) {
        target.searchParams.set('state', query.state);
      }
      res.redirect(HttpStatus.FOUND, target.toString());
    };

    if (client.status === 'BLOCKED') {
      redirectError('unauthorized_client', 'Este cliente de IA está bloqueado no FonoGames.');
      return;
    }

    const parsed = OAuthAuthorizeQuerySchema.safeParse(query);
    if (!parsed.success) {
      redirectError(
        'invalid_request',
        parsed.error.issues[0]?.message ?? 'Parâmetros OAuth inválidos.',
      );
      return;
    }

    if (parsed.data.resource !== this.tokensService.getExpectedResourceUri()) {
      redirectError(
        'invalid_target',
        'O parâmetro resource deve apontar para o endpoint MCP do FonoGames.',
      );
      return;
    }

    const requestedScopes = parseRequestedScopes(parsed.data.scope);
    const authRequest = await this.prisma.oAuthAuthorizationRequest.create({
      data: {
        aiClientId: client.id,
        redirectUri: parsed.data.redirect_uri,
        state: parsed.data.state ?? null,
        codeChallenge: parsed.data.code_challenge,
        requestedScopes,
        resource: parsed.data.resource,
        expiresAt: new Date(Date.now() + AUTH_REQUEST_TTL_MS),
      },
    });

    const consentUrl = `${env.WEB_APP_URL}/conectar-ia?request=${encodeURIComponent(authRequest.id)}`;
    res.redirect(HttpStatus.FOUND, consentUrl);
  }

  @Post('token')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @Header('Pragma', 'no-cache')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  async token(@Body() body: unknown) {
    const parsed = OAuthTokenRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        error: 'invalid_request',
        error_description: parsed.error.issues[0]?.message ?? 'Requisição de token inválida.',
      });
    }
    return this.tokensService.exchangeToken(parsed.data);
  }

  @Post('revoke')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  async revoke(@Body() body: unknown) {
    const parsed = OAuthRevokeRequestSchema.safeParse(body);
    if (parsed.success) {
      await this.tokensService.revokeToken(parsed.data.token);
    }
    return { revoked: true };
  }
}
