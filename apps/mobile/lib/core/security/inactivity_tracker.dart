import 'dart:async';
import 'secure_session_storage.dart';

typedef ClockUtc = DateTime Function();

/// Controla a janela de inatividade de 30 minutos exigida pela Constituição da FonoGames.
/// Funciona tanto com o app em primeiro plano (timer) quanto ao retomar do background
/// (comparação de timestamp UTC persistido no cofre seguro).
class InactivityTracker {
  InactivityTracker({
    required this._storage,
    required this._onTimeout,
    this._timeoutDuration = const Duration(minutes: 30),
    ClockUtc? clock,
  }) : _clock = clock ?? (() => DateTime.now().toUtc());

  final SessionStorage _storage;
  final Future<void> Function() _onTimeout;
  final Duration _timeoutDuration;
  final ClockUtc _clock;

  Timer? _timer;
  DateTime? _lastPersistedAt;
  bool _isActive = false;

  /// Verifica se o timestamp salvo já ultrapassou a janela de 30 minutos.
  Future<bool> isExpired() async {
    final lastActivity = await _storage.readLastActivityUtc();
    if (lastActivity == null) {
      return false;
    }
    return _clock().difference(lastActivity) >= _timeoutDuration;
  }

  /// Inicia o monitoramento (deve ser chamado quando há sessão ativa).
  Future<void> start() async {
    _isActive = true;
    final expired = await isExpired();
    if (expired) {
      await _triggerTimeout();
      return;
    }
    await recordActivity(forcePersist: true);
  }

  /// Registra atividade do usuário (toque/navegação) com throttling de escrita no cofre.
  Future<void> recordActivity({bool forcePersist = false}) async {
    if (!_isActive) {
      return;
    }
    final now = _clock();
    _scheduleTimer();

    final shouldPersist = forcePersist ||
        _lastPersistedAt == null ||
        now.difference(_lastPersistedAt!) >= const Duration(seconds: 15);
    if (shouldPersist) {
      _lastPersistedAt = now;
      await _storage.touchActivity(now);
    }
  }

  /// Chamado quando o app retorna do background (`AppLifecycleState.resumed`).
  Future<bool> checkOnResume() async {
    if (!_isActive) {
      return false;
    }
    if (await isExpired()) {
      await _triggerTimeout();
      return true;
    }
    await recordActivity(forcePersist: true);
    return false;
  }

  void stop() {
    _isActive = false;
    _timer?.cancel();
    _timer = null;
  }

  void dispose() {
    stop();
  }

  void _scheduleTimer() {
    _timer?.cancel();
    _timer = Timer(_timeoutDuration, () {
      if (_isActive) {
        unawaited(_triggerTimeout());
      }
    });
  }

  Future<void> _triggerTimeout() async {
    stop();
    await _onTimeout();
  }
}
