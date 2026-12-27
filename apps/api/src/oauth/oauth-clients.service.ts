import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import type { AiClient } from '@prisma/client';
import {
  isAllowedOAuthRedirectUri,
  isHttpsUrl,
  OAuthClientRegistrationRequestSchema,
  type OAuthClientRegistrationRequest,
  type OAuthClientRegistrationResponse,
} from '@fono/shared';
import { PrismaService } from '../prisma/prisma.service';
import { generateOpaqueToken, sha256Hex } from './pkce.util';

const CIMD_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CIMD_FETCH_TIMEOUT_MS = 3000;
const CIMD_MAX_BYTES = 5 * 1024;

@Injectable()
export class OAuthClientsService {
  private readonly logger = new Logger(OAuthClientsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async registerDynamicClient(
    rawBody: unknown,
    clientIp?: string,
  ): Promise<OAuthClientRegistrationResponse> {
    const parsed = OAuthClientRegistrationRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      const hasRedirectIssue = parsed.error.issues.some((issue) =>
        issue.path.includes('redirect_uris'),
      );
      throw new BadRequestException({
        error: hasRedirectIssue ? 'invalid_redirect_uri' : 'invalid_client_metadata',
        error_description: parsed.error.issues[0]?.message ?? 'Metadados do cliente inválidos.',
      });
    }

    const input: OAuthClientRegistrationRequest = parsed.data;
    const clientId = generateOpaqueToken('fgc_');
    const ipHash = clientIp ? sha256Hex(clientIp) : null;

    const created = await this.prisma.aiClient.create({
      data: {
        clientId,
        registrationType: 'DYNAMIC',
        clientName: input.client_name,
        clientUri: input.client_uri ?? null,
        logoUri: input.logo_uri ?? null,
        redirectUris: input.redirect_uris,
        status: 'ACTIVE',
        registeredFromIp: ipHash,
      },
    });

    return {
      client_id: created.clientId,
      client_id_issued_at: Math.floor(created.createdAt.getTime() / 1000),
      client_name: created.clientName,
      redirect_uris: created.redirectUris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    };
  }

  async resolveClient(clientId: string): Promise<AiClient | null> {
    const existing = await this.prisma.aiClient.findUnique({
      where: { clientId },
    });

    if (existing) {
      if (
        existing.registrationType === 'METADATA_DOCUMENT' &&
        (!existing.metadataFetchedAt ||
          Date.now() - existing.metadataFetchedAt.getTime() > CIMD_CACHE_TTL_MS)
      ) {
        return this.fetchAndUpsertMetadataClient(clientId, existing);
      }
      return existing;
    }

    if (isHttpsUrl(clientId)) {
      return this.fetchAndUpsertMetadataClient(clientId, null);
    }

    return null;
  }

  assertClientAllowedForRedirect(client: AiClient, redirectUri: string): void {
    if (client.status === 'BLOCKED') {
      throw new ForbiddenException({
        error: 'unauthorized_client',
        error_description: 'Este cliente de IA está bloqueado no FonoGames.',
      });
    }

    if (!client.redirectUris.includes(redirectUri)) {
      throw new BadRequestException({
        error: 'invalid_redirect_uri',
        error_description: 'redirect_uri não corresponde ao registro do cliente.',
      });
    }
  }

  private async fetchAndUpsertMetadataClient(
    metadataUrl: string,
    existing: AiClient | null,
  ): Promise<AiClient | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CIMD_FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(metadataUrl, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!response.ok) {
        return existing;
      }

      const text = await response.text();
      if (Buffer.byteLength(text, 'utf8') > CIMD_MAX_BYTES) {
        this.logger.warn(`Documento CIMD excedeu 5KB: ${metadataUrl}`);
        return existing;
      }

      const json: unknown = JSON.parse(text);
      if (!json || typeof json !== 'object') {
        return existing;
      }

      const record = json as Record<string, unknown>;
      if (record.client_id !== metadataUrl) {
        return existing;
      }

      const redirectUris = Array.isArray(record.redirect_uris)
        ? record.redirect_uris.filter(
            (uri): uri is string => typeof uri === 'string' && isAllowedOAuthRedirectUri(uri),
          )
        : [];
      if (redirectUris.length === 0 || redirectUris.length > 5) {
        return existing;
      }

      const rawName =
        typeof record.client_name === 'string' && record.client_name.trim().length > 0
          ? record.client_name.replace(/<[^>]*>/g, '').trim().slice(0, 120)
          : new URL(metadataUrl).hostname;
      const logoUri =
        typeof record.logo_uri === 'string' && isHttpsUrl(record.logo_uri)
          ? record.logo_uri
          : null;
      const clientUri =
        typeof record.client_uri === 'string' && isHttpsUrl(record.client_uri)
          ? record.client_uri
          : null;

      return this.prisma.aiClient.upsert({
        where: { clientId: metadataUrl },
        update: {
          clientName: rawName,
          clientUri,
          logoUri,
          redirectUris,
          metadataFetchedAt: new Date(),
        },
        create: {
          clientId: metadataUrl,
          registrationType: 'METADATA_DOCUMENT',
          clientName: rawName,
          clientUri,
          logoUri,
          redirectUris,
          status: 'ACTIVE',
          metadataFetchedAt: new Date(),
        },
      });
    } catch {
      return existing;
    } finally {
      clearTimeout(timer);
    }
  }
}
