import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Response } from 'express';
import { env } from '../config/env';
import { OAuthTokensService } from '../oauth/oauth-tokens.service';
import { sha256Hex } from '../oauth/pkce.util';
import { PrismaService } from '../prisma/prisma.service';
import type { McpAuthenticatedRequest } from './mcp-context.interface';

@Injectable()
export class McpBearerGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly oauthTokensService: OAuthTokensService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<McpAuthenticatedRequest>();
    const res = context.switchToHttp().getResponse<Response>();

    const authHeader = req.headers.authorization;
    const rawHeader = Array.isArray(authHeader) ? authHeader[0] : authHeader;
    if (!rawHeader || !rawHeader.startsWith('Bearer ')) {
      this.setWwwAuthenticate(res, 'invalid_token', 'Token de acesso ausente.');
      throw new UnauthorizedException({
        error: 'invalid_token',
        error_description: 'Token Bearer obrigatório para acessar o conector MCP.',
      });
    }

    const rawToken = rawHeader.slice('Bearer '.length).trim();
    if (!rawToken) {
      this.setWwwAuthenticate(res, 'invalid_token', 'Token vazio.');
      throw new UnauthorizedException({ error: 'invalid_token' });
    }

    const tokenHash = sha256Hex(rawToken);
    const accessToken = await this.prisma.oAuthAccessToken.findUnique({
      where: { tokenHash },
      include: {
        aiConnection: {
          include: {
            aiClient: true,
            user: {
              include: {
                professionalProfile: { select: { id: true, deletedAt: true } },
                patientProfile: { select: { id: true, deletedAt: true } },
              },
            },
          },
        },
      },
    });

    const now = new Date();
    if (!accessToken || accessToken.expiresAt.getTime() <= now.getTime()) {
      this.setWwwAuthenticate(res, 'invalid_token', 'Access token inválido ou expirado.');
      throw new UnauthorizedException({
        error: 'invalid_token',
        error_description: 'Access token inválido ou expirado.',
      });
    }

    const conn = accessToken.aiConnection;
    if (conn.status !== 'ACTIVE' || conn.aiClient.status !== 'ACTIVE') {
      this.setWwwAuthenticate(res, 'invalid_token', 'Conexão revogada ou cliente bloqueado.');
      throw new UnauthorizedException({
        error: 'invalid_token',
        error_description: 'Conexão de IA revogada ou expirada. Reconecte pelo FonoGames.',
      });
    }

    if (conn.expiresAt.getTime() <= now.getTime()) {
      await this.prisma.aiConnection.update({
        where: { id: conn.id },
        data: { status: 'EXPIRED', endedAt: now, endReason: 'IDLE_EXPIRED' },
      });
      this.setWwwAuthenticate(res, 'invalid_token', 'Conexão expirada por inatividade.');
      throw new UnauthorizedException({
        error: 'invalid_token',
        error_description: 'Conexão expirada por inatividade. Reconecte pelo link de login.',
      });
    }

    const user = conn.user;
    if (
      user.status !== 'ACTIVE' ||
      user.deletedAt !== null ||
      user.role === 'ADMIN' ||
      user.role !== conn.roleAtGrant
    ) {
      await this.prisma.aiConnection.updateMany({
        where: { id: conn.id, status: 'ACTIVE' },
        data: {
          status: 'REVOKED',
          endedAt: now,
          endReason:
            user.role !== conn.roleAtGrant ? 'ROLE_CHANGED' : 'ACCOUNT_DEACTIVATED',
        },
      });
      this.setWwwAuthenticate(res, 'invalid_token', 'Conta alterada ou inativa.');
      throw new UnauthorizedException({
        error: 'invalid_token',
        error_description: 'Conexão encerrada devido a alteração na conta.',
      });
    }

    await this.oauthTokensService.touchConnectionUsage(conn);

    req.mcpContext = {
      connectionId: conn.id,
      userId: user.id,
      displayName: user.name,
      role: user.role,
      professionalId:
        user.professionalProfile && !user.professionalProfile.deletedAt
          ? user.professionalProfile.id
          : null,
      patientId:
        user.patientProfile && !user.patientProfile.deletedAt
          ? user.patientProfile.id
          : null,
      scopes: conn.scopes,
      expiresAt: conn.expiresAt,
    };

    return true;
  }

  private setWwwAuthenticate(res: Response, error: string, description: string): void {
    const metadataUrl = `${env.PUBLIC_API_URL}/.well-known/oauth-protected-resource`;
    res.setHeader(
      'WWW-Authenticate',
      `Bearer resource_metadata="${metadataUrl}", error="${error}", error_description="${description}"`,
    );
  }
}
