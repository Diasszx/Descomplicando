import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert } from '@/components/ui/alert';
import { useClinicalContext } from '@/features/patients/context/clinical-context';
import { useGameDetail } from '../hooks/use-game-detail';
import { GameRunner } from '../components/game-runner';
import { GamesAppShell } from '../components/games-app-shell';

export function GamePlayPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { selectedPatient } = useClinicalContext();
  const detailQuery = useGameDetail(slug, selectedPatient?.id);

  const isForbidden =
    axios.isAxiosError(detailQuery.error) && detailQuery.error.response?.status === 403;

  return (
    <GamesAppShell
      pageTitle={detailQuery.data?.name ?? 'Jogo Terapêutico'}
      pageSubtitle={
        detailQuery.data?.categoryLabel ?? 'Prepare-se para iniciar a atividade fonoaudiológica.'
      }
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/jogos"
            className="inline-flex h-9 items-center justify-center rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-card focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Voltar ao catálogo
          </Link>
        </div>

        {detailQuery.isLoading ? (
          <div className="space-y-4" aria-busy="true">
            <Skeleton className="h-10 w-72" />
            <div className="grid gap-4 sm:grid-cols-3">
              <Skeleton className="h-44 w-full rounded-2xl" />
              <Skeleton className="h-44 w-full rounded-2xl" />
              <Skeleton className="h-44 w-full rounded-2xl" />
            </div>
          </div>
        ) : detailQuery.isError || !detailQuery.data ? (
          <Alert variant="destructive">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">
                {isForbidden
                  ? 'Este jogo não está liberado no seu plano terapêutico ativo.'
                  : 'Não foi possível carregar este jogo no momento.'}
              </p>
              {!isForbidden && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void detailQuery.refetch()}
                >
                  <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Tentar novamente
                </Button>
              )}
            </div>
          </Alert>
        ) : (
          <GameRunner game={detailQuery.data} />
        )}
      </div>
    </GamesAppShell>
  );
}
