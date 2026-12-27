import * as React from 'react';
import { toast } from 'sonner';
import { Clock, History, ShieldOff, Sparkles, Trash2 } from 'lucide-react';
import type { AiConnectionSummary } from '@fono/shared';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useAiConnectionAudit,
  useAiConnections,
  useRevokeAiConnection,
} from '../hooks/use-ai-connections';
import { ConnectAiQuickStartCard } from '../components/connect-ai-quick-start-card';

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export const AiConnectionsPage: React.FC = () => {
  const connectionsQuery = useAiConnections(true);
  const revokeMutation = useRevokeAiConnection();
  const [selectedConnection, setSelectedConnection] =
    React.useState<AiConnectionSummary | null>(null);
  const auditQuery = useAiConnectionAudit(selectedConnection?.id ?? null, 1);

  const handleRevoke = async (conn: AiConnectionSummary) => {
    try {
      await revokeMutation.mutateAsync(conn.id);
      toast.success(`Conexão com ${conn.clientName} revogada imediatamente.`);
    } catch {
      toast.error('Não foi possível revogar a conexão. Tente novamente.');
    }
  };

  const items = connectionsQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Conexões de IA (MCP)
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Acompanhe quais assistentes de IA têm acesso à sua conta, veja o histórico dos últimos 90
          dias e revogue o acesso a qualquer momento.
        </p>
      </div>

      <ConnectAiQuickStartCard />

      {connectionsQuery.isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      )}

      {connectionsQuery.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            Erro ao carregar conexões de IA.{' '}
            <button
              type="button"
              className="underline font-medium"
              onClick={() => void connectionsQuery.refetch()}
            >
              Tentar novamente
            </button>
          </AlertDescription>
        </Alert>
      )}

      {!connectionsQuery.isLoading && !connectionsQuery.isError && items.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center space-y-2">
            <ShieldOff className="h-8 w-8 mx-auto text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">Nenhuma IA conectada</p>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Para conectar uma IA compatível (como Muse ou Claude), adicione o conector MCP do
              FonoGames no aplicativo da IA e siga o link de login.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {items.map((conn) => (
          <Card key={conn.id} className="rounded-2xl">
            <CardHeader className="pb-3 flex flex-row items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <CardTitle className="text-base">{conn.clientName}</CardTitle>
                  <Badge variant={conn.status === 'ACTIVE' ? 'default' : 'secondary'}>
                    {conn.status === 'ACTIVE'
                      ? 'Ativa'
                      : conn.status === 'EXPIRED'
                        ? 'Expirada'
                        : 'Revogada'}
                  </Badge>
                  {conn.scopes.map((scope) => (
                    <Badge key={scope} variant="outline">
                      {scope === 'fono:write' ? 'Escrita' : 'Leitura'}
                    </Badge>
                  ))}
                </div>
                <CardDescription className="text-xs">
                  Domínio: {conn.clientRedirectHost} · Conectada em {formatDateTime(conn.createdAt)}{' '}
                  · Último uso: {formatDateTime(conn.lastUsedAt)}
                </CardDescription>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedConnection(conn)}
                >
                  <History className="h-4 w-4 mr-1" />
                  Histórico
                </Button>
                {conn.status === 'ACTIVE' && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-destructive border-destructive/40 hover:bg-destructive/10"
                    disabled={revokeMutation.isPending}
                    onClick={() => void handleRevoke(conn)}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Revogar
                  </Button>
                )}
              </div>
            </CardHeader>

            {conn.status === 'ACTIVE' && (
              <CardContent className="pt-0">
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Expira em <strong>{conn.daysUntilExpiry} dias</strong> se não for usada.
                </p>
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      {selectedConnection && (
        <Card className="rounded-2xl border-primary/30">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">
                Histórico de auditoria — {selectedConnection.clientName}
              </CardTitle>
              <CardDescription className="text-xs">
                Ações registradas nos últimos 90 dias (sem dados clínicos sensíveis).
              </CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setSelectedConnection(null)}
            >
              Fechar
            </Button>
          </CardHeader>
          <CardContent>
            {auditQuery.isLoading && <Skeleton className="h-24 w-full" />}
            {!auditQuery.isLoading && (auditQuery.data?.items.length ?? 0) === 0 && (
              <p className="text-xs text-muted-foreground py-4 text-center">
                Nenhuma chamada registrada nos últimos 90 dias.
              </p>
            )}
            <div className="divide-y divide-border">
              {auditQuery.data?.items.map((entry) => (
                <div
                  key={entry.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-medium">{entry.toolName}</span>
                      <Badge variant="outline">
                        {entry.operation === 'WRITE' ? 'Escrita' : 'Leitura'}
                      </Badge>
                      <Badge
                        variant={entry.outcome === 'SUCCESS' ? 'secondary' : 'destructive'}
                      >
                        {entry.outcome}
                      </Badge>
                    </div>
                    {entry.patientName && (
                      <p className="text-muted-foreground">Paciente: {entry.patientName}</p>
                    )}
                  </div>
                  <span className="text-muted-foreground shrink-0">
                    {formatDateTime(entry.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
