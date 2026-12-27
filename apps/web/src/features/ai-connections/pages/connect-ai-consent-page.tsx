import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertCircle, CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useConsentRequest,
  useSubmitConsentDecision,
} from '../hooks/use-ai-connections';

export const ConnectAiConsentPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const requestId = searchParams.get('request');
  const consentQuery = useConsentRequest(requestId);
  const submitMutation = useSubmitConsentDecision(requestId ?? '');

  const [grantWrite, setGrantWrite] = React.useState(false);
  const [acceptedTerms, setAcceptedTerms] = React.useState(false);

  const handleDecision = async (approve: boolean) => {
    if (!requestId || !consentQuery.data) return;
    if (approve && consentQuery.data.termsRequired && !acceptedTerms) {
      toast.error('Aceite o termo de responsabilidade LGPD para continuar.');
      return;
    }

    try {
      const response = await submitMutation.mutateAsync({
        approve,
        grantWrite: approve ? grantWrite : false,
        acceptTermsVersion:
          approve && consentQuery.data.termsRequired
            ? consentQuery.data.termsVersion
            : undefined,
      });
      window.location.assign(response.redirectUrl);
    } catch {
      toast.error('Não foi possível concluir a autorização. Tente iniciar novamente pela IA.');
    }
  };

  if (!requestId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Link de conexão inválido</CardTitle>
            <CardDescription>
              Inicie a conexão diretamente pelo seu assistente de IA (ex.: Muse).
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (consentQuery.isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <Card className="max-w-lg w-full p-6 space-y-4">
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-10 w-full" />
        </Card>
      </div>
    );
  }

  if (consentQuery.isError || !consentQuery.data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              Conexão indisponível
            </CardTitle>
            <CardDescription>
              Este link expirou, já foi usado ou o seu perfil não tem permissão para conectar IAs.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const data = consentQuery.data;
  const requestedWrite = data.requestedScopes.includes('fono:write');

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-6">
      <Card className="max-w-xl w-full shadow-lg">
        <CardHeader className="space-y-2">
          <div className="flex items-center gap-2 text-primary">
            <Sparkles className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wide">
              Conector MCP FonoGames
            </span>
          </div>
          <CardTitle className="text-xl">
            Autorizar <span className="text-primary">{data.client.name}</span>?
          </CardTitle>
          <CardDescription>
            Domínio de retorno verificado:{' '}
            <strong className="text-foreground">{data.client.redirectHost}</strong>. Você está
            conectando como <strong className="text-foreground">{data.user.name}</strong> (
            {data.user.role}).
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {data.existingConnection && (
            <Alert>
              <AlertDescription className="text-xs">
                Você já possui uma conexão ativa com <strong>{data.client.name}</strong>. Ao
                aprovar, a nova autorização substituirá a anterior.
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-3">
            <p className="text-sm font-medium text-foreground">Níveis de acesso</p>

            <div className="rounded-xl border border-border bg-muted/40 p-3 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">Leitura</span>
                  <Badge variant="secondary">Obrigatório</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Consultar informações permitidas ao seu perfil (sem CPF, senhas ou contatos
                  sensíveis).
                </p>
              </div>
            </div>

            {requestedWrite && (
              <label className="rounded-xl border border-border p-3 flex items-start gap-3 cursor-pointer hover:bg-muted/30 transition-colors">
                <input
                  type="checkbox"
                  checked={grantWrite}
                  onChange={(e) => setGrantWrite(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-input"
                />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">Escrita</span>
                    <Badge variant="outline">Opcional</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Permite alterar planos, metas semanais e pré-cadastrar pacientes (que sempre
                    exigem sua confirmação humana no painel antes de enviar convite).
                  </p>
                </div>
              </label>
            )}
          </div>

          {data.termsRequired && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-3 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                Termo de Responsabilidade LGPD ({data.termsVersion})
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Ao conectar uma IA de terceiros, dados resumidos de evolução dos seus pacientes
                serão compartilhados com o serviço externo escolhido por você. Todas as chamadas
                ficam registradas em auditoria por 90 dias e a conexão expira automaticamente após
                30 dias sem uso.
              </p>
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="h-4 w-4 rounded border-input"
                />
                Li e aceito o termo de responsabilidade LGPD para uso de assistentes de IA.
              </label>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={submitMutation.isPending}
              onClick={() => void handleDecision(false)}
            >
              Recusar
            </Button>
            <Button
              type="button"
              disabled={
                submitMutation.isPending || (data.termsRequired && !acceptedTerms)
              }
              onClick={() => void handleDecision(true)}
            >
              {submitMutation.isPending ? 'Autorizando...' : `Autorizar ${data.client.name}`}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
