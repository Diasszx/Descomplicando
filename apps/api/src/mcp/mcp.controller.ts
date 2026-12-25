import { Controller, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import type { Request, Response } from 'express';
import { McpBearerGuard } from './mcp-bearer.guard';
import type { McpAuthenticatedRequest } from './mcp-context.interface';
import { McpServerFactory } from './mcp-server.factory';

@ApiExcludeController()
@Controller('mcp')
@UseGuards(McpBearerGuard)
export class McpController {
  constructor(private readonly serverFactory: McpServerFactory) {}

  @Post()
  async handleMcpRequest(
    @Req() req: Request & McpAuthenticatedRequest,
    @Res() res: Response,
  ): Promise<void> {
    const ctx = req.mcpContext;
    if (!ctx) {
      res.status(401).json({ error: 'invalid_token' });
      return;
    }

    const server = this.serverFactory.createForContext(ctx);
    const transport = new StreamableHTTPServerTransport({
      enableJsonResponse: true,
    });

    res.on('close', () => {
      void transport.close();
      void server.close();
    });

    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  }
}
