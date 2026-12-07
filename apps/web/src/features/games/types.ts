import type { GameLevelConfig, RecordGameAttemptRequest } from '@fono/shared';

export type GameAttemptPayload = RecordGameAttemptRequest;

export interface GameEngineProps<TConfig extends GameLevelConfig = GameLevelConfig> {
  levelConfig: TConfig;
  resolveMediaUrl: (relativePath: string) => string;
  onAttempt: (attempt: GameAttemptPayload) => void;
  onComplete: () => void;
  onAbortRequest: () => void;
}
