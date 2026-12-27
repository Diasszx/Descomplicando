import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/core/api/generated/api.dart';
import 'package:fono_mobile/features/patients/application/clinical_context_controller.dart';

PatientsListResponseDtoItemsItem _fakePatient() {
  return PatientsListResponseDtoItemsItem(
    id: '550e8400-e29b-41d4-a716-446655440010',
    userId: '550e8400-e29b-41d4-a716-446655440011',
    name: 'Ana Silva',
    email: 'mae@exemplo.com',
    birthDate: '2018-05-10',
    ageGroup: 'Escolar (6-9)',
    activePlanId: '550e8400-e29b-41d4-a716-446655440012',
    activePlanStatus: PatientsListResponseDtoItemsItemActivePlanStatus.active,
    lastLoginAt: null,
    createdAt: DateTime.utc(2026, 12, 1),
    releasedGames: const [],
    weeklyGoal: const PatientsListResponseDtoItemsItemWeeklyGoal(
      isEnabled: false,
      daysOfWeek: [],
      reminderTime: null,
      timezone: 'America/Sao_Paulo',
      targetDaysPerWeek: 0,
      completedDaysThisWeek: 0,
      remainingDaysThisWeek: 0,
      completedDatesThisWeek: [],
      completedToday: false,
      isGoalMetThisWeek: false,
      weekStartDate: '2026-12-21',
      weekEndDate: '2026-12-27',
      patientNotificationsEnabled: true,
    ),
  );
}

void main() {
  test('seleciona paciente, bloqueia troca durante partida e exige desbloqueio quando travado', () async {
    var unlockAllowed = false;
    final container = ProviderContainer(
      overrides: [
        clinicalContextProvider.overrideWith(
          () => ClinicalContextController(
            deviceUnlock: (_) async => unlockAllowed,
          ),
        ),
      ],
    );
    addTearDown(container.dispose);

    final notifier = container.read(clinicalContextProvider.notifier);
    final patient = _fakePatient();

    expect(container.read(clinicalContextProvider).isAttendingPatient, isFalse);

    expect(notifier.selectPatient(patient), isTrue);
    expect(container.read(clinicalContextProvider).selectedPatient?.id, patient.id);

    // Bloqueia saída durante partida ativa (FR-007)
    notifier.setGameInProgress(true);
    expect(notifier.clearPatient(), isFalse);
    notifier.setGameInProgress(false);

    // Ativa trava de sessão (FR-009)
    expect(notifier.lockSession(), isTrue);
    expect(container.read(clinicalContextProvider).isSessionLocked, isTrue);
    expect(notifier.clearPatient(), isFalse);

    // Desbloqueio falho mantém travado
    expect(await notifier.unlockSessionWithDeviceAuth(), isFalse);
    expect(container.read(clinicalContextProvider).isSessionLocked, isTrue);

    // Desbloqueio bem-sucedido libera saída
    unlockAllowed = true;
    expect(await notifier.unlockSessionWithDeviceAuth(), isTrue);
    expect(container.read(clinicalContextProvider).isSessionLocked, isFalse);
    expect(notifier.clearPatient(), isTrue);
    expect(container.read(clinicalContextProvider).isAttendingPatient, isFalse);
  });
}
