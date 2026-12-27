import { Link } from 'react-router-dom';
import { History, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert } from '@/components/ui/alert';
import { ActivePatientBanner } from '@/features/patients/components/active-patient-banner';
import { useClinicalContext } from '@/features/patients/context/clinical-context';
import { useGameHistory } from '../hooks/use-game-history';
import { SessionHistoryList } from '../components/session-history-list';
import { GamesAppShell } from '../components/games-app-shell';
import { TmfHistorySection } from '@/features/voice-tmf/components/tmf-history-section';

export function GameHistoryPage() {
  const { selectedPatient } = useClinicalContext();
  const historyQuery = useGameHistory(selectedPatient?.id);
  const sessions = historyQuery.data?.items ?? [];

  return (
    <GamesAppShell
      pageTitle="Histórico de Sessões"
      pageSubtitle={
        selectedPatient
          ? `Exibindo apenas as sessões registradas para ${selectedPatient.name}.`
          : 'Consulte suas partidas concluídas, abandonadas e o detalhamento de cada tentativa por estímulo.'
      }
    >
      <div className="space-y-6">
        <ActivePatientBanner showSelectorWhenEmpty />

        {historyQuery.isLoading ? (
          <div className="space-y-3" aria-busy="true">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        ) : historyQuery.isError ? (
          <Alert variant="destructive">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">Não foi possível carregar o histórico de sessões.</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void historyQuery.refetch()}
              >
                <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Tentar novamente
              </Button>
            </div>
          </Alert>
        ) : sessions.length === 0 ? (
          <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-10 text-center">
            <History className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
            <h2 className="text-lg font-bold text-foreground">Nenhuma sessão registrada ainda</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Inicie uma partida no catálogo de jogos para acompanhar acertos, erros e tempo de resposta por estímulo.
            </p>
            <Link
              to="/jogos"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              Ir para o catálogo
            </Link>
          </section>
        ) : (
          <SessionHistoryList sessions={sessions} />
        )}

        <TmfHistorySection {...(selectedPatient ? { patientId: selectedPatient.id } : {})} />
      </div>
    </GamesAppShell>
  );
}
