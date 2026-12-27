import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  GoneException,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { OAuthScope } from '@prisma/client';
import {
  AI_TERMS_CURRENT_VERSION,
  OAuthConsentDecisionRequestSchema,
  type OAuthConsentDecisionResponse,
  type OAuthConsentRequestDetails,
} from '@fono/shared';
import {
  CurrentUser,
  type CurrentAuthUser,
} from '../auth/decorators/current-user.decorator';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { SessionReadyGuard } from '../auth/guards/session-ready.guard';
import { PrismaService } from '../prisma/prisma.service';
import { OAuthTokensService } from './oauth-tokens.service';
import { extractRedirectHost, scopesToStrings } from './pkce.util';

@ApiTags('OAuth Consent')
@ApiBearerAuth()
@Controller('oauth/consent-requests')
@UseGuards(FirebaseAuthGuard, SessionReadyGuard)
export class OAuthConsentController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokensService: OAuthTokensService,
  ) {}

  @Get(':requestId')
  async getConsentRequest(
    @Param('requestId', new ParseUUIDPipe()) requestId: string,
    @CurrentUser() user: CurrentAuthUser,
  ): Promise<OAuthConsentRequestDetails> {
    this.assertUserAllowed(user);

    const request = await this.prisma.oAuthAuthorizationRequest.findUnique({
      where: { id: requestId },
      include: { aiClient: true },
    });

    if (
      !request ||
      request.decision !== null ||
      request.expiresAt.getTime() < Date.now()
    ) {
      throw new GoneException({
        statusCode: 410,
        code: 'CONSENT_REQUEST_EXPIRED',
        message: 'Este link de conexão expirou ou já foi utilizado. Inicie novamente pela IA.',
      });
    }

    const [existingConnection, acceptedTerms] = await Promise.all([
      this.prisma.aiConnection.findFirst({
        where: {
          userId: user.id,
          aiClientId: request.aiClientId,
          status: 'ACTIVE',
        },
        select: { id: true, scopes: true },
      }),
      user.role === 'PROFISSIONAL'
        ? this.prisma.aiConsentAcceptance.findUnique({
            where: {
              userId_termsVersion: {
                userId: user.id,
                termsVersion: AI_TERMS_CURRENT_VERSION,
              },
            },
          })
        : Promise.resolve(null),
    ]);

    return {
      requestId: request.id,
      client: {
        name: request.aiClient.clientName,
        redirectHost: extractRedirectHost(request.redirectUri),
        logoUri: request.aiClient.logoUri,
      },
      requestedScopes: scopesToStrings(request.requestedScopes),
      user: {
        name: user.name,
        role: user.role as 'PROFISSIONAL' | 'PACIENTE' | 'AUTONOMO',
      },
      termsRequired: user.role === 'PROFISSIONAL' && acceptedTerms === null,
      termsVersion: AI_TERMS_CURRENT_VERSION,
      existingConnection: existingConnection
        ? {
            id: existingConnection.id,
            scopes: scopesToStrings(existingConnection.scopes),
          }
        : null,
    };
  }

  @Post(':requestId/decision')
  @HttpCode(HttpStatus.OK)
  async submitDecision(
    @Param('requestId', new ParseUUIDPipe()) requestId: string,
    @Body() rawBody: unknown,
    @CurrentUser() user: CurrentAuthUser,
  ): Promise<OAuthConsentDecisionResponse> {
    this.assertUserAllowed(user);

    const parsed = OAuthConsentDecisionRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new UnprocessableEntityException({
        statusCode: 422,
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Decisão de consentimento inválida.',
      });
    }

    const request = await this.prisma.oAuthAuthorizationRequest.findUnique({
      where: { id: requestId },
      include: { aiClient: true },
    });

    if (
      !request ||
      request.decision !== null ||
      request.expiresAt.getTime() < Date.now()
    ) {
      throw new GoneException({
        statusCode: 410,
        code: 'CONSENT_REQUEST_EXPIRED',
        message: 'Este link de conexão expirou ou já foi utilizado.',
      });
    }

    const target = new URL(request.redirectUri);
    if (request.state) {
      target.searchParams.set('state', request.state);
    }

    if (!parsed.data.approve) {
      await this.prisma.oAuthAuthorizationRequest.update({
        where: { id: request.id },
        data: { userId: user.id, decision: 'DENIED' },
      });
      target.searchParams.set('error', 'access_denied');
      target.searchParams.set('error_description', 'O usuário recusou a conexão.');
      return { redirectUrl: target.toString() };
    }

    if (user.role === 'PROFISSIONAL') {
      const existingAcceptance = await this.prisma.aiConsentAcceptance.findUnique({
        where: {
          userId_termsVersion: {
            userId: user.id,
            termsVersion: AI_TERMS_CURRENT_VERSION,
          },
        },
      });
      if (!existingAcceptance) {
        if (parsed.data.acceptTermsVersion !== AI_TERMS_CURRENT_VERSION) {
          throw new UnprocessableEntityException({
            statusCode: 422,
            code: 'TERMS_ACCEPTANCE_REQUIRED',
            message:
              'Aceite o termo de responsabilidade LGPD antes de conectar uma IA à sua conta profissional.',
          });
        }
        await this.prisma.aiConsentAcceptance.create({
          data: {
            userId: user.id,
            termsVersion: AI_TERMS_CURRENT_VERSION,
          },
        });
      }
    }

    const grantedScopes: OAuthScope[] = ['READ'];
    if (parsed.data.grantWrite && request.requestedScopes.includes('WRITE')) {
      grantedScopes.push('WRITE');
    }

    const now = new Date();
    const expiresAt = this.tokensService.computeIdleExpiryDate(user.role, now);

    const connection = await this.prisma.$transaction(async (tx) => {
      // Invariante FR-009: substitui qualquer conexão ativa anterior do mesmo par usuário + IA
      await tx.aiConnection.updateMany({
        where: {
          userId: user.id,
          aiClientId: request.aiClientId,
          status: 'ACTIVE',
        },
        data: {
          status: 'REVOKED',
          endedAt: now,
          endReason: 'REPLACED_BY_RECONNECT',
        },
      });

      const created = await tx.aiConnection.create({
        data: {
          userId: user.id,
          aiClientId: request.aiClientId,
          scopes: grantedScopes,
          roleAtGrant: user.role,
          status: 'ACTIVE',
          lastUsedAt: now,
          expiresAt,
        },
      });

      await tx.oAuthAuthorizationRequest.update({
        where: { id: request.id },
        data: {
          userId: user.id,
          decision: 'APPROVED',
        },
      });

      return created;
    });

    const code = await this.tokensService.issueAuthorizationCode({
      authorizationRequestId: request.id,
      aiConnectionId: connection.id,
    });
    target.searchParams.set('code', code);

    return { redirectUrl: target.toString() };
  }

  private assertUserAllowed(user: CurrentAuthUser): void {
    if (user.role === 'ADMIN') {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'AI_CONNECTION_ROLE_NOT_ALLOWED',
        message: 'Contas administrativas não podem conectar assistentes de IA via MCP.',
      });
    }
    if (user.status !== 'ACTIVE') {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'ACCOUNT_INACTIVE',
        message: 'Sua conta está inativa.',
      });
    }
  }
}
