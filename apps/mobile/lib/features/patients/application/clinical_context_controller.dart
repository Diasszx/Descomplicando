import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:local_auth/local_auth.dart';
import '../../../core/api/generated/api.dart';

typedef DeviceUnlockCallback = Future<bool> Function(String reason);

@immutable
class ClinicalContextState {
  const ClinicalContextState({
    this.selectedPatient,
    this.isSessionLocked = false,
    this.isGameInProgress = false,
  });

  final PatientsListResponseDtoItemsItem? selectedPatient;
  final bool isSessionLocked;
  final bool isGameInProgress;

  bool get isAttendingPatient => selectedPatient != null;

  ClinicalContextState copyWith({
    PatientsListResponseDtoItemsItem? selectedPatient,
    bool clearPatient = false,
    bool? isSessionLocked,
    bool? isGameInProgress,
  }) {
    return ClinicalContextState(
      selectedPatient: clearPatient ? null : (selectedPatient ?? this.selectedPatient),
      isSessionLocked: isSessionLocked ?? this.isSessionLocked,
      isGameInProgress: isGameInProgress ?? this.isGameInProgress,
    );
  }
}

class ClinicalContextController extends Notifier<ClinicalContextState> {
  ClinicalContextController({DeviceUnlockCallback? deviceUnlock})
      : _deviceUnlock = deviceUnlock ?? _defaultDeviceUnlock;

  final DeviceUnlockCallback _deviceUnlock;

  static Future<bool> _defaultDeviceUnlock(String reason) async {
    try {
      final localAuth = LocalAuthentication();
      final supported = await localAuth.isDeviceSupported();
      if (!supported) {
        return true;
      }
      return await localAuth.authenticate(
        localizedReason: reason,
        options: const AuthenticationOptions(
          biometricOnly: false,
          stickyAuth: true,
        ),
      );
    } catch (_) {
      return false;
    }
  }

  @override
  ClinicalContextState build() => const ClinicalContextState();

  /// Seleciona um paciente para atendimento clínico presencial.
  /// Bloqueado se houver partida em andamento (FR-007).
  bool selectPatient(PatientsListResponseDtoItemsItem patient) {
    if (state.isGameInProgress) {
      return false;
    }
    state = state.copyWith(
      selectedPatient: patient,
      isSessionLocked: false,
    );
    return true;
  }

  /// Volta ao Modo Teste Livre (bloqueado se partida em andamento ou sessão travada).
  bool clearPatient() {
    if (state.isGameInProgress || state.isSessionLocked) {
      return false;
    }
    state = state.copyWith(clearPatient: true, isSessionLocked: false);
    return true;
  }

  void setGameInProgress(bool inProgress) {
    state = state.copyWith(isGameInProgress: inProgress);
  }

  /// Ativa a trava de tela na sessão do paciente (FR-009).
  bool lockSession() {
    if (!state.isAttendingPatient) {
      return false;
    }
    state = state.copyWith(isSessionLocked: true);
    return true;
  }

  /// Desbloqueia a sessão usando biometria ou PIN do dispositivo (FR-009).
  Future<bool> unlockSessionWithDeviceAuth() async {
    if (!state.isSessionLocked) {
      return true;
    }
    final ok = await _deviceUnlock(
      'Confirme sua identidade para sair da sessão do paciente e voltar à carteira.',
    );
    if (ok) {
      state = state.copyWith(isSessionLocked: false);
    }
    return ok;
  }

  /// Limpa todo o contexto clínico no logout ou timeout de inatividade.
  void reset() {
    state = const ClinicalContextState();
  }
}

final clinicalContextProvider =
    NotifierProvider<ClinicalContextController, ClinicalContextState>(
  ClinicalContextController.new,
);
