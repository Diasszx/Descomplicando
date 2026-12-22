import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/api/generated/api.dart';
import '../../../../core/config/media_url.dart';
import '../../application/game_session_controller.dart';
import '../../application/games_providers.dart';
import '../../domain/game_session_state.dart';
import '../../engines/game_engine_registry.dart';
import '../widgets/exit_game_dialog.dart';
import '../widgets/game_summary_card.dart';
import 'game_detail_page.dart';

class GamePlayPage extends ConsumerStatefulWidget {
  const GamePlayPage({
    super.key,
    required this.slug,
    this.levelId,
    this.routeArgs,
    this.registry = const GameEngineRegistry(),
  });

  final String slug;
  final String? levelId;
  final GamePlayRouteArgs? routeArgs;
  final GameEngineRegistry registry;

  @override
  ConsumerState<GamePlayPage> createState() => _GamePlayPageState();
}

class _GamePlayPageState extends ConsumerState<GamePlayPage> {
  bool _isSfxMuted = false;
  bool _sessionBootstrapped = false;
  int _engineRunKey = 0;
  GameDetailResponseDto? _activeGame;
  GameDetailResponseDtoLevelsItem? _activeLevel;

  @override
  void initState() {
    super.initState();
    final args = widget.routeArgs;
    if (args != null) {
      _activeGame = args.game;
      _activeLevel = args.level;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          _startInitialSession(args.game, args.level);
        }
      });
    }
  }

  void _startInitialSession(
    GameDetailResponseDto game,
    GameDetailResponseDtoLevelsItem level,
  ) {
    if (_sessionBootstrapped) {
      return;
    }
    _sessionBootstrapped = true;
    ref
        .read(gameSessionControllerProvider.notifier)
        .startSession(game: game, level: level);
  }

  void _safeBack() {
    if (!mounted) {
      return;
    }
    final router = GoRouter.maybeOf(context);
    if (router != null) {
      if (router.canPop()) {
        router.pop();
      } else {
        router.go('/shell');
      }
      return;
    }
    Navigator.of(context).maybePop();
  }

  Future<void> _handleAbortRequest() async {
    final sessionState = ref.read(gameSessionControllerProvider);
    if (sessionState.phase != GameSessionPhase.playing) {
      _safeBack();
      return;
    }

    final confirmed = await showExitGameDialog(context);
    if (!confirmed || !mounted) {
      return;
    }

    final summary = await ref
        .read(gameSessionControllerProvider.notifier)
        .finishSession(FinishGameSessionRequestDtoStatus.abandoned);
    if (summary != null && mounted) {
      _safeBack();
    }
  }

  Future<void> _handlePlayAgain() async {
    final ok = await ref
        .read(gameSessionControllerProvider.notifier)
        .restartCurrentLevel();
    if (ok && mounted) {
      setState(() {
        _engineRunKey += 1;
      });
    }
  }

  Future<void> _handleNextLevel(
    GameDetailResponseDto game,
    GameDetailResponseDtoLevelsItem nextLevel,
  ) async {
    setState(() {
      _activeGame = game;
      _activeLevel = nextLevel;
      _engineRunKey += 1;
    });
    await ref
        .read(gameSessionControllerProvider.notifier)
        .startSession(game: game, level: nextLevel);
  }

  @override
  Widget build(BuildContext context) {
    final sessionState = ref.watch(gameSessionControllerProvider);
    final detailAsync = ref.watch(gameDetailProvider(widget.slug));

    final game = detailAsync.asData?.value ?? _activeGame;
    final level = _resolveActiveLevel(game) ?? _activeLevel;

    if (!_sessionBootstrapped && game != null && level != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          _startInitialSession(game, level);
        }
      });
    }

    final isPlaying = sessionState.phase == GameSessionPhase.playing;
    final descriptor =
        (game != null && level != null) ? widget.registry.resolve(game, level) : null;

    final nextLevel = _findNextLevel(game, level);

    return PopScope(
      canPop: !isPlaying,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && isPlaying) {
          _handleAbortRequest();
        }
      },
      child: Scaffold(
        appBar: AppBar(
          title: Text(
            level != null
                ? 'Nível ${level.levelNumber} • ${level.title}'
                : (game?.name ?? 'Partida'),
          ),
          actions: [
            IconButton(
              onPressed: () {
                setState(() {
                  _isSfxMuted = !_isSfxMuted;
                });
              },
              tooltip: _isSfxMuted
                  ? 'Ativar efeitos sonoros'
                  : 'Silenciar efeitos sonoros',
              icon: Icon(
                _isSfxMuted
                    ? Icons.volume_off_rounded
                    : Icons.volume_up_rounded,
              ),
            ),
          ],
        ),
        body: SafeArea(
          child: _buildBody(
            context: context,
            game: game,
            level: level,
            descriptor: descriptor,
            sessionState: sessionState,
            nextLevel: nextLevel,
          ),
        ),
      ),
    );
  }

  GameDetailResponseDtoLevelsItem? _resolveActiveLevel(
    GameDetailResponseDto? game,
  ) {
    if (game == null) {
      return null;
    }
    final targetId = _activeLevel?.id ?? widget.levelId;
    if (targetId == null) {
      return game.levels.isNotEmpty ? game.levels.first : null;
    }
    for (final item in game.levels) {
      if (item.id == targetId) {
        return item;
      }
    }
    return _activeLevel;
  }

  GameDetailResponseDtoLevelsItem? _findNextLevel(
    GameDetailResponseDto? game,
    GameDetailResponseDtoLevelsItem? currentLevel,
  ) {
    if (game == null || currentLevel == null) {
      return null;
    }
    for (final candidate in game.levels) {
      if (candidate.levelNumber == currentLevel.levelNumber + 1 &&
          candidate.isUnlocked) {
        return candidate;
      }
    }
    return null;
  }

  Widget _buildBody({
    required BuildContext context,
    required GameDetailResponseDto? game,
    required GameDetailResponseDtoLevelsItem? level,
    required GameEngineDescriptor? descriptor,
    required GameSessionUiState sessionState,
    required GameDetailResponseDtoLevelsItem? nextLevel,
  }) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;

    if (game == null || level == null) {
      return const Center(child: CircularProgressIndicator());
    }

    if (descriptor == null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(
            'Este jogo ainda não está disponível no aplicativo mobile.',
            style: theme.textTheme.bodyLarge,
            textAlign: TextAlign.center,
          ),
        ),
      );
    }

    return switch (sessionState.phase) {
      GameSessionPhase.idle || GameSessionPhase.starting => Center(
          child: Semantics(
            label: 'Preparando partida',
            child: const CircularProgressIndicator(),
          ),
        ),
      GameSessionPhase.finishing => const Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              CircularProgressIndicator(),
              SizedBox(height: 16),
              Text('Salvando seu resultado...'),
            ],
          ),
        ),
      GameSessionPhase.completed => sessionState.summary != null
          ? GameSummaryCard(
              summary: sessionState.summary!,
              nextLevel: nextLevel,
              onNextLevel: nextLevel != null
                  ? () => _handleNextLevel(game, nextLevel)
                  : null,
              onPlayAgain: _handlePlayAgain,
              onBackToLevels: _safeBack,
            )
          : const SizedBox.shrink(),
      GameSessionPhase.error => Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.error_outline_rounded,
                      size: 44,
                      color: colorScheme.error,
                    ),
                    const SizedBox(height: 12),
                    Text(
                      sessionState.errorMessage ??
                          'Não foi possível completar a operação.',
                      textAlign: TextAlign.center,
                      style: theme.textTheme.bodyMedium?.copyWith(
                        color: colorScheme.onSurface,
                      ),
                    ),
                    const SizedBox(height: 20),
                    if (sessionState.pendingFinishStatus != null)
                      FilledButton.icon(
                        onPressed: () {
                          ref
                              .read(gameSessionControllerProvider.notifier)
                              .retryPendingFinish();
                        },
                        icon: const Icon(Icons.refresh_rounded),
                        label: const Text('Tentar salvar novamente'),
                      )
                    else if (!sessionState.isAccessRevoked)
                      FilledButton.icon(
                        onPressed: () {
                          ref
                              .read(gameSessionControllerProvider.notifier)
                              .startSession(game: game, level: level);
                        },
                        icon: const Icon(Icons.refresh_rounded),
                        label: const Text('Tentar novamente'),
                      ),
                    const SizedBox(height: 10),
                    OutlinedButton(
                      onPressed: _safeBack,
                      child: const Text('Voltar'),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      GameSessionPhase.playing => KeyedSubtree(
          key: ValueKey<String>('${level.id}_$_engineRunKey'),
          child: descriptor.build(
            context: context,
            game: game,
            level: level,
            resolveMediaUrl: resolveGameMediaUrl,
            onAttempt: (attempt) {
              ref
                  .read(gameSessionControllerProvider.notifier)
                  .recordAttempt(attempt);
            },
            onComplete: () {
              ref
                  .read(gameSessionControllerProvider.notifier)
                  .finishSession(FinishGameSessionRequestDtoStatus.completed);
            },
            onAbortRequest: _handleAbortRequest,
            isSfxMuted: _isSfxMuted,
          ),
        ),
    };
  }
}
