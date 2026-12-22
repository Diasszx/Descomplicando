import 'dart:async';
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/api/generated/api.dart';
import '../../../../core/audio/feedback_sounds_service.dart';
import '../../../../core/audio/game_audio_player.dart';
import '../../../../core/theme/app_theme.dart';
import '../game_engine_registry.dart';
import 'sound_image_shuffle.dart';

/// Engine nativa do jogo "Associação Som-Imagem" com paridade integral à web:
/// - Embaralhamento de rodadas e opções a cada partida;
/// - Reprodução automática do estímulo sonoro + botão "Repetir som" ilimitado;
/// - Regra "tentar até acertar" sem punição em caso de erro;
/// - Registro de cada tentativa (sequenceOrder, roundNumber, stimulus, option, isCorrect, reactionTimeMs);
/// - Acessibilidade nativa (Semantics, alvos >= 48x48dp, MediaQuery.disableAnimations);
/// - Pausa automática do áudio ao ir para background (WidgetsBindingObserver).
class SoundImageGameWidget extends ConsumerStatefulWidget {
  const SoundImageGameWidget({
    super.key,
    required this.config,
    required this.resolveMediaUrl,
    required this.onAttempt,
    required this.onComplete,
    required this.onAbortRequest,
    required this.isSfxMuted,
    this.random,
    this.transitionDelay = const Duration(milliseconds: 850),
  });

  final GameDetailResponseDtoLevelsItemConfigObject config;
  final String Function(String relativePath) resolveMediaUrl;
  final GameAttemptCallback onAttempt;
  final VoidCallback onComplete;
  final VoidCallback onAbortRequest;
  final bool isSfxMuted;
  final Random? random;
  final Duration transitionDelay;

  @override
  ConsumerState<SoundImageGameWidget> createState() =>
      _SoundImageGameWidgetState();
}

class _SoundImageGameWidgetState extends ConsumerState<SoundImageGameWidget>
    with WidgetsBindingObserver {
  late final List<GameDetailResponseDtoLevelsItemConfigObjectRoundsItem>
      _preparedRounds;
  late final GameAudioPlayer _audioPlayer;

  int _roundIndex = 0;
  int _sequenceOrder = 0;
  DateTime _roundStartedAt = DateTime.now();
  String? _feedbackOptionId;
  bool? _feedbackIsCorrect;
  bool _isTransitioning = false;
  bool _isLoadingAudio = false;
  bool _audioFailed = false;
  Timer? _transitionTimer;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _audioPlayer = ref.read(gameAudioPlayerFactoryProvider)();
    _preparedRounds = _prepareRounds(widget.config.rounds, widget.random);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        _startCurrentRound();
      }
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.inactive ||
        state == AppLifecycleState.hidden) {
      unawaited(_audioPlayer.pause());
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _transitionTimer?.cancel();
    unawaited(_audioPlayer.dispose());
    super.dispose();
  }

  List<GameDetailResponseDtoLevelsItemConfigObjectRoundsItem> _prepareRounds(
    List<GameDetailResponseDtoLevelsItemConfigObjectRoundsItem> rounds,
    Random? random,
  ) {
    final shuffledRounds = shuffleList(rounds, random: random);
    return shuffledRounds
        .map(
          (round) => GameDetailResponseDtoLevelsItemConfigObjectRoundsItem(
            stimulusId: round.stimulusId,
            stimulusLabel: round.stimulusLabel,
            audioPath: round.audioPath,
            correctOptionId: round.correctOptionId,
            options: shuffleList(round.options, random: random),
          ),
        )
        .toList(growable: false);
  }

  GameDetailResponseDtoLevelsItemConfigObjectRoundsItem? get _currentRound {
    if (_roundIndex < 0 || _roundIndex >= _preparedRounds.length) {
      return null;
    }
    return _preparedRounds[_roundIndex];
  }

  void _startCurrentRound() {
    setState(() {
      _roundStartedAt = DateTime.now();
      _feedbackOptionId = null;
      _feedbackIsCorrect = null;
      _audioFailed = false;
    });
    unawaited(_playCurrentStimulus());
  }

  Future<void> _playCurrentStimulus() async {
    final round = _currentRound;
    if (round == null || !mounted) {
      return;
    }

    setState(() {
      _isLoadingAudio = true;
      _audioFailed = false;
    });

    try {
      final url = widget.resolveMediaUrl(round.audioPath);
      await _audioPlayer.playUrl(url);
      if (mounted) {
        setState(() {
          _isLoadingAudio = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _isLoadingAudio = false;
          _audioFailed = true;
        });
      }
    }
  }

  void _handleSelectOption(
    GameDetailResponseDtoLevelsItemConfigObjectRoundsItemOptionsItem option,
  ) {
    final round = _currentRound;
    if (round == null || _isTransitioning) {
      return;
    }

    final isCorrect = option.optionId == round.correctOptionId;
    _sequenceOrder += 1;
    final elapsedMs = DateTime.now().difference(_roundStartedAt).inMilliseconds;
    final reactionTimeMs = elapsedMs < 0 ? 0 : elapsedMs;

    widget.onAttempt(
      RecordGameAttemptRequestDto(
        sequenceOrder: _sequenceOrder,
        roundNumber: _roundIndex + 1,
        stimulusId: round.stimulusId,
        stimulusLabel: round.stimulusLabel,
        selectedOptionId: option.optionId,
        selectedOptionLabel: option.label,
        isCorrect: isCorrect,
        reactionTimeMs: reactionTimeMs,
      ),
    );

    if (!widget.isSfxMuted) {
      final sfx = ref.read(feedbackSoundsServiceProvider);
      if (isCorrect) {
        final isLastRound = _roundIndex + 1 >= _preparedRounds.length;
        unawaited(
          isLastRound ? sfx.playLevelComplete() : sfx.playSuccess(),
        );
      } else {
        unawaited(sfx.playError());
      }
    }

    setState(() {
      _feedbackOptionId = option.optionId;
      _feedbackIsCorrect = isCorrect;
    });

    if (!isCorrect) {
      // Regra pedagógica: tentar até acertar na mesma rodada, sem punição.
      return;
    }

    final disableAnimations = MediaQuery.maybeOf(context)?.disableAnimations ?? false;
    final effectiveDelay = disableAnimations
        ? const Duration(milliseconds: 250)
        : widget.transitionDelay;

    setState(() {
      _isTransitioning = true;
    });

    _transitionTimer?.cancel();
    _transitionTimer = Timer(effectiveDelay, () {
      if (!mounted) {
        return;
      }
      setState(() {
        _isTransitioning = false;
      });
      if (_roundIndex + 1 >= _preparedRounds.length) {
        widget.onComplete();
      } else {
        setState(() {
          _roundIndex += 1;
        });
        _startCurrentRound();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final round = _currentRound;
    if (round == null) {
      return const SizedBox.shrink();
    }

    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final fonoTheme = context.fonoTheme;
    final totalRounds = _preparedRounds.length;
    final progress = (_roundIndex + 1) / totalRounds;
    final disableAnimations = MediaQuery.of(context).disableAnimations;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'RODADA ${_roundIndex + 1} DE $totalRounds',
                      style: theme.textTheme.labelMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.8,
                        color: colorScheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Ouça o som e escolha a figura correspondente',
                      style: theme.textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: colorScheme.onSurface,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              OutlinedButton.icon(
                onPressed: _isTransitioning ? null : widget.onAbortRequest,
                icon: const Icon(Icons.logout_rounded, size: 18),
                label: const Text('Sair'),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Semantics(
            label: 'Progresso: rodada ${_roundIndex + 1} de $totalRounds',
            child: ClipRRect(
              borderRadius: BorderRadius.circular(999),
              child: LinearProgressIndicator(
                value: progress,
                minHeight: 10,
                backgroundColor: colorScheme.surfaceContainerHighest,
                valueColor: AlwaysStoppedAnimation<Color>(fonoTheme.highlight),
              ),
            ),
          ),
          const SizedBox(height: 18),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                children: [
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      onPressed: _isLoadingAudio ? null : _playCurrentStimulus,
                      icon: _isLoadingAudio
                          ? SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: colorScheme.onPrimary,
                              ),
                            )
                          : const Icon(Icons.volume_up_rounded),
                      label: Text(
                        _isLoadingAudio ? 'Carregando áudio...' : 'Repetir som',
                      ),
                    ),
                  ),
                  if (_audioFailed) ...[
                    const SizedBox(height: 12),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: fonoTheme.gameAmberSubtle,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: fonoTheme.gameAmber.withValues(alpha: 0.4),
                        ),
                      ),
                      child: Row(
                        children: [
                          Icon(
                            Icons.hearing_disabled_rounded,
                            color: fonoTheme.statusMedium,
                            size: 20,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              'Áudio indisponível no momento. Dica visual: "${round.stimulusLabel}". Você pode tocar em "Repetir som" para tentar novamente.',
                              style: theme.textTheme.bodySmall?.copyWith(
                                color: colorScheme.onSurface,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          if (_feedbackIsCorrect != null) ...[
            const SizedBox(height: 12),
            _RoundFeedbackBanner(
              isCorrect: _feedbackIsCorrect!,
              fonoTheme: fonoTheme,
            ),
          ],
          const SizedBox(height: 18),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: round.options.length,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              mainAxisSpacing: 12,
              crossAxisSpacing: 12,
              childAspectRatio: 0.88,
            ),
            itemBuilder: (context, index) {
              final option = round.options[index];
              final isSelected = _feedbackOptionId == option.optionId;
              final isCorrectSelection =
                  isSelected && (_feedbackIsCorrect ?? false);
              final isWrongSelection =
                  isSelected && !(_feedbackIsCorrect ?? true);

              return _OptionTile(
                option: option,
                resolveMediaUrl: widget.resolveMediaUrl,
                isCorrectSelection: isCorrectSelection,
                isWrongSelection: isWrongSelection,
                disabled: _isTransitioning,
                disableAnimations: disableAnimations,
                fonoTheme: fonoTheme,
                onTap: () => _handleSelectOption(option),
              );
            },
          ),
        ],
      ),
    );
  }
}

class _RoundFeedbackBanner extends StatelessWidget {
  const _RoundFeedbackBanner({
    required this.isCorrect,
    required this.fonoTheme,
  });

  final bool isCorrect;
  final FonoThemeExtension fonoTheme;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final bgColor =
        isCorrect ? fonoTheme.highlightSubtle : fonoTheme.gameAmberSubtle;
    final iconColor =
        isCorrect ? fonoTheme.statusEasy : fonoTheme.statusMedium;
    final text = isCorrect
        ? 'Muito bem! Você acertou!'
        : 'Quase lá! Ouça o som novamente e tente outra figura.';

    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: bgColor,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: iconColor.withValues(alpha: 0.45)),
        ),
        child: Row(
          children: [
            Icon(
              isCorrect
                  ? Icons.check_circle_rounded
                  : Icons.lightbulb_outline_rounded,
              color: iconColor,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                text,
                style: theme.textTheme.bodyMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: colorScheme.onSurface,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _OptionTile extends StatelessWidget {
  const _OptionTile({
    required this.option,
    required this.resolveMediaUrl,
    required this.isCorrectSelection,
    required this.isWrongSelection,
    required this.disabled,
    required this.disableAnimations,
    required this.fonoTheme,
    required this.onTap,
  });

  final GameDetailResponseDtoLevelsItemConfigObjectRoundsItemOptionsItem option;
  final String Function(String relativePath) resolveMediaUrl;
  final bool isCorrectSelection;
  final bool isWrongSelection;
  final bool disabled;
  final bool disableAnimations;
  final FonoThemeExtension fonoTheme;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;

    Color borderColor = colorScheme.outline;
    Color bgColor = colorScheme.surface;
    if (isCorrectSelection) {
      borderColor = fonoTheme.statusEasy;
      bgColor = fonoTheme.highlightSubtle;
    } else if (isWrongSelection) {
      borderColor = fonoTheme.statusMedium;
      bgColor = fonoTheme.gameAmberSubtle;
    }

    String? imageUrl;
    try {
      imageUrl = resolveMediaUrl(option.imagePath);
    } catch (_) {
      imageUrl = null;
    }

    return Semantics(
      button: true,
      enabled: !disabled,
      label: 'Opção ${option.label}: ${option.imageAlt}',
      child: AnimatedContainer(
        duration: disableAnimations
            ? Duration.zero
            : const Duration(milliseconds: 180),
        decoration: BoxDecoration(
          color: bgColor,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: borderColor,
            width: isCorrectSelection || isWrongSelection ? 2.5 : 1.2,
          ),
        ),
        child: Material(
          color: Colors.transparent,
          borderRadius: BorderRadius.circular(18),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: disabled ? null : onTap,
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Expanded(
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: imageUrl != null
                          ? Image.network(
                              imageUrl,
                              fit: BoxFit.contain,
                              semanticLabel: option.imageAlt,
                              errorBuilder: (_, _, _) => _ImagePlaceholder(
                                label: option.label,
                              ),
                            )
                          : _ImagePlaceholder(label: option.label),
                    ),
                  ),
                  const SizedBox(height: 10),
                  Text(
                    option.label,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.center,
                    style: theme.textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: colorScheme.onSurface,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _ImagePlaceholder extends StatelessWidget {
  const _ImagePlaceholder({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    return Container(
      width: double.infinity,
      color: colorScheme.surfaceContainerHighest,
      alignment: Alignment.center,
      padding: const EdgeInsets.all(8),
      child: Icon(
        Icons.image_outlined,
        size: 36,
        color: colorScheme.onSurfaceVariant,
      ),
    );
  }
}
