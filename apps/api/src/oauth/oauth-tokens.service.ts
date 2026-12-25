import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import type { AiConnection, OAuthScope, UserRole } from '@prisma/client';
import type { OAuthTokenRequest, OAuthTokenResponse } from '@fono/shared';
import { env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import {
  generateOpaqueToken,
  scopesToStrings,
  sha256Hex,
  verifyPkceS256,
} from './pkce.util';

const ACCESS_TOKEN_TTL_SECONDS = 3600;
const AUTH_CODE_TTL_MS = 60 * 1000;
const LAST_USED_THROTTLE_MS = 60 * 60 * 1000;

@Injectable()
export class OAuthTokensService {
  constructor(private readonly prisma: PrismaService) {}

  getExpectedResourceUri(): string {
    return `${env.PUBLIC_API_URL}/mcp`;
  }

  computeIdleExpiryDate(role: UserRole, from: Date = new Date()): Date {
    const days =
      role === 'PROFISSIONAL'
        ? env.AI_CONNECTION_IDLE_DAYS_PROFESSIONAL
        : env.AI_CONNECTION_IDLE_DAYS_DEFAULT;
    return new Date(from.getTime() + days * 24 * 60 * 60 * 1000);
  }

  async issueAuthorizationCode(params: {
    authorizationRequestId: string;
    aiConnectionId: string;
  }): Promise<string> {
    const rawCode = generateOpaqueToken('fgac_');
    const codeHash = sha256Hex(rawCode);
    await this.prisma.oAuthAuthorizationCode.create({
      data: {
        codeHash,
        authorizationRequestId: params.authorizationRequestId,
        aiConnectionId: params.aiConnectionId,
        expiresAt: new Date(Date.now() + AUTH_CODE_TTL_MS),
      },
    });
    return rawCode;
  }

  async exchangeToken(input: OAuthTokenRequest): Promise<OAuthTokenResponse> {
    if (input.grant_type === 'authorization_code') {
      return this.exchangeAuthorizationCode(input);
    }
    return this.exchangeRefreshToken(input);
  }

  async revokeToken(rawToken: string): Promise<void> {
    const hash = sha256Hex(rawToken);
    const access = await this.prisma.oAuthAccessToken.findUnique({
      where: { tokenHash: hash },
      select: { aiConnectionId: true },
    });
    const refresh = access
      ? null
      : await this.prisma.oAuthRefreshToken.findUnique({
          where: { tokenHash: hash },
          select: { aiConnectionId: true },
        });

    const connectionId = access?.aiConnectionId ?? refresh?.aiConnectionId;
    if (!connectionId) {
      return;
    }

    await this.prisma.aiConnection.updateMany({
      where: { id: connectionId, status: 'ACTIVE' },
      data: {
        status: 'REVOKED',
        endedAt: new Date(),
        endReason: 'USER_REVOKED',
      },
    });
  }

  async touchConnectionUsage(connection: Pick<AiConnection, 'id' | 'roleAtGrant' | 'lastUsedAt'>): Promise<void> {
    const now = new Date();
    if (now.getTime() - connection.lastUsedAt.getTime() < LAST_USED_THROTTLE_MS) {
      return;
    }
    const nextExpiry = this.computeIdleExpiryDate(connection.roleAtGrant, now);
    await this.prisma.aiConnection.update({
      where: { id: connection.id },
      data: {
        lastUsedAt: now,
        expiresAt: nextExpiry,
        expiryWarningSentAt: null,
      },
    });
  }

  private async exchangeAuthorizationCode(
    input: Extract<OAuthTokenRequest, { grant_type: 'authorization_code' }>,
  ): Promise<OAuthTokenResponse> {
    if (input.resource !== this.getExpectedResourceUri()) {
      throw new BadRequestException({
        error: 'invalid_target',
        error_description: 'Parâmetro resource não corresponde ao recurso MCP do FonoGames.',
      });
    }

    const codeHash = sha256Hex(input.code);
    const record = await this.prisma.oAuthAuthorizationCode.findUnique({
      where: { codeHash },
      include: {
        authorizationRequest: { include: { aiClient: true } },
        aiConnection: true,
      },
    });

    if (!record) {
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: 'Código de autorização inválido.',
      });
    }

    // Reuso de código já consumido revoga a conexão inteira (OAuth 2.1)
    if (record.consumedAt) {
      await this.prisma.aiConnection.updateMany({
        where: { id: record.aiConnectionId, status: 'ACTIVE' },
        data: {
          status: 'REVOKED',
          endedAt: new Date(),
          endReason: 'REFRESH_TOKEN_REUSE',
        },
      });
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: 'Código de autorização já utilizado.',
      });
    }

    if (record.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: 'Código de autorização expirado.',
      });
    }

    if (
      record.authorizationRequest.aiClient.clientId !== input.client_id ||
      record.authorizationRequest.redirectUri !== input.redirect_uri
    ) {
      throw new UnauthorizedException({
        error: 'invalid_client',
        error_description: 'Cliente ou redirect_uri não corresponde à solicitação.',
      });
    }

    if (!verifyPkceS256(input.code_verifier, record.authorizationRequest.codeChallenge)) {
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: 'Falha na verificação PKCE (code_verifier inválido).',
      });
    }

    if (record.aiConnection.status !== 'ACTIVE') {
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: 'Conexão não está ativa.',
      });
    }

    const rawAccess = generateOpaqueToken('fgat_');
    const rawRefresh = generateOpaqueToken('fgrt_');
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.oAuthAuthorizationCode.update({
        where: { id: record.id },
        data: { consumedAt: now },
      }),
      this.prisma.oAuthAccessToken.create({
        data: {
          tokenHash: sha256Hex(rawAccess),
          aiConnectionId: record.aiConnectionId,
          expiresAt: new Date(now.getTime() + ACCESS_TOKEN_TTL_SECONDS * 1000),
        },
      }),
      this.prisma.oAuthRefreshToken.create({
        data: {
          tokenHash: sha256Hex(rawRefresh),
          aiConnectionId: record.aiConnectionId,
        },
      }),
    ]);

    return {
      access_token: rawAccess,
      token_type: 'Bearer',
      expires_in: ACCESS_TOKEN_TTL_SECONDS,
      refresh_token: rawRefresh,
      scope: scopesToStrings(record.aiConnection.scopes as OAuthScope[]).join(' '),
    };
  }

  private async exchangeRefreshToken(
    input: Extract<OAuthTokenRequest, { grant_type: 'refresh_token' }>,
  ): Promise<OAuthTokenResponse> {
    if (input.resource && input.resource !== this.getExpectedResourceUri()) {
      throw new BadRequestException({
        error: 'invalid_target',
        error_description: 'Parâmetro resource inválido.',
      });
    }

    const tokenHash = sha256Hex(input.refresh_token);
    const existing = await this.prisma.oAuthRefreshToken.findUnique({
      where: { tokenHash },
      include: {
        aiConnection: {
          include: { aiClient: true, user: true },
        },
      },
    });

    if (!existing) {
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: 'Refresh token inválido.',
      });
    }

    if (existing.aiConnection.aiClient.clientId !== input.client_id) {
      throw new UnauthorizedException({
        error: 'invalid_client',
        error_description: 'client_id não corresponde ao token.',
      });
    }

    // Detecção de roubo: reuso de refresh token já rotacionado revoga a conexão
    if (existing.rotatedAt) {
      await this.prisma.aiConnection.updateMany({
        where: { id: existing.aiConnectionId, status: 'ACTIVE' },
        data: {
          status: 'REVOKED',
          endedAt: new Date(),
          endReason: 'REFRESH_TOKEN_REUSE',
        },
      });
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: 'Refresh token reutilizado. Conexão revogada por segurança.',
      });
    }

    const conn = existing.aiConnection;
    const now = new Date();
    if (
      conn.status !== 'ACTIVE' ||
      conn.aiClient.status !== 'ACTIVE' ||
      conn.user.status !== 'ACTIVE' ||
      conn.user.deletedAt !== null ||
      conn.user.role !== conn.roleAtGrant
    ) {
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: 'Conexão revogada ou inválida.',
      });
    }

    if (conn.expiresAt.getTime() <= now.getTime()) {
      await this.prisma.aiConnection.update({
        where: { id: conn.id },
        data: {
          status: 'EXPIRED',
          endedAt: now,
          endReason: 'IDLE_EXPIRED',
        },
      });
      throw new BadRequestException({
        error: 'invalid_grant',
        error_description: 'Conexão expirada por inatividade.',
      });
    }

    const rawAccess = generateOpaqueToken('fgat_');
    const rawRefresh = generateOpaqueToken('fgrt_');
    const nextExpiry = this.computeIdleExpiryDate(conn.roleAtGrant, now);

    await this.prisma.$transaction([
      this.prisma.oAuthRefreshToken.update({
        where: { id: existing.id },
        data: { rotatedAt: now },
      }),
      this.prisma.oAuthRefreshToken.create({
        data: {
          tokenHash: sha256Hex(rawRefresh),
          aiConnectionId: conn.id,
        },
      }),
      this.prisma.oAuthAccessToken.create({
        data: {
          tokenHash: sha256Hex(rawAccess),
          aiConnectionId: conn.id,
          expiresAt: new Date(now.getTime() + ACCESS_TOKEN_TTL_SECONDS * 1000),
        },
      }),
      this.prisma.aiConnection.update({
        where: { id: conn.id },
        data: {
          lastUsedAt: now,
          expiresAt: nextExpiry,
          expiryWarningSentAt: null,
        },
      }),
    ]);

    return {
      access_token: rawAccess,
      token_type: 'Bearer',
      expires_in: ACCESS_TOKEN_TTL_SECONDS,
      refresh_token: rawRefresh,
      scope: scopesToStrings(conn.scopes as OAuthScope[]).join(' '),
    };
  }
}
