import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { SoundImageLevelConfig } from '@fono/shared';
import type { GameEngineProps } from '../types';

type RegisteredGameComponent = LazyExoticComponent<
  ComponentType<GameEngineProps<SoundImageLevelConfig>>
>;

export const GAME_ENGINE_REGISTRY: Record<string, RegisteredGameComponent> = {
  'associacao-som-imagem': lazy(() => import('../engines/sound-image/sound-image-game')),
};
