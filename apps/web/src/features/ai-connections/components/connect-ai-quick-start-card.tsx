import * as React from 'react';
import { toast } from 'sonner';
import { Copy, ExternalLink, Sparkles } from 'lucide-react';
import { webEnv } from '@/lib/env';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

function buildMcpUrl(): string {
  return `${webEnv.VITE_API_URL.replace(/\/+$/, '')}/mcp`;
}

function buildConnectPrompt(mcpUrl: string): string {
  return [
    'Create a Custom Connector for a new remote MCP server, then connect to it:',
    'Name: FonoGames',
    'Transport: remote streamable HTTP',
    `URL: ${mcpUrl}`,
    'Auth: OAuth',
  ].join('\n');
}

interface AiTarget {
  id: 'muse' | 'claude' | 'chatgpt';
  label: string;
  buildUrl: (encodedPrompt: string) => string;
}

const AI_TARGETS: readonly AiTarget[] = [
  {
    id: 'muse',
    label: 'Conectar no Muse',
    buildUrl: (q) => `https://www.meta.ai/chat?text=${q}`,
  },
  {
    id: 'claude',
    label: 'Conectar no Claude',
    buildUrl: (q) => `https://claude.ai/new?q=${q}`,
  },
  {
    id: 'chatgpt',
    label: 'Conectar no ChatGPT',
    buildUrl: (q) => `https://chatgpt.com/?q=${q}`,
  },
];

export const ConnectAiQuickStartCard: React.FC = () => {
  const mcpUrl = React.useMemo(() => buildMcpUrl(), []);
  const promptText = React.useMemo(() => buildConnectPrompt(mcpUrl), [mcpUrl]);

  const copyPromptSilently = async (): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(promptText);
      return true;
    } catch {
      return false;
    }
  };

  const handleOpenAi = async (target: AiTarget) => {
    await copyPromptSilently();
    const url = target.buildUrl(encodeURIComponent(promptText));
    window.open(url, '_blank', 'noopener,noreferrer');
    toast.info(
      'Abrindo assistente de IA. A mensagem também foi copiada — se não preencher automaticamente, basta colar e enviar!',
    );
  };

  const handleCopyOnly = async () => {
    const ok = await copyPromptSilently();
    if (ok) {
      toast.success('Comando de conexão copiado! Cole no chat da sua IA.');
    } else {
      toast.error('Não foi possível copiar automaticamente.');
    }
  };

  return (
    <Card className="rounded-2xl border-primary/25 bg-primary/5">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          Conectar um assistente de IA em 1 clique
        </CardTitle>
        <CardDescription className="text-xs">
          Escolha sua IA abaixo. Ela abrirá com a mensagem pronta — envie, clique no link de login
          que a IA responder e aprove o acesso.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {AI_TARGETS.map((target, index) => (
            <Button
              key={target.id}
              type="button"
              size="sm"
              variant={index === 0 ? 'default' : 'outline'}
              onClick={() => void handleOpenAi(target)}
            >
              <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
              {target.label}
            </Button>
          ))}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => void handleCopyOnly()}
          >
            <Copy className="h-3.5 w-3.5 mr-1.5" />
            Copiar comando
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Endpoint MCP: <code className="font-mono text-foreground">{mcpUrl}</code>
        </p>
      </CardContent>
    </Card>
  );
};
