import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api/generated/api.dart';
import '../../../core/notifications/push_notification_service.dart';
import '../../auth/application/auth_controller.dart';
import '../../auth/domain/auth_state.dart';
import '../data/notifications_repository.dart';

class WeeklyGoalController extends AsyncNotifier<WeeklyGoalProgressDto?> {
  @override
  Future<WeeklyGoalProgressDto?> build() async {
    final authState = ref.watch(authControllerProvider);
    if (authState is! AuthAuthenticated ||
        authState.session.user.role != AuthSessionResponseDtoUserRole.paciente) {
      return null;
    }

    final repository = ref.read(notificationsRepositoryProvider);
    return repository.getMyWeeklyGoalProgress();
  }

  Future<void> refresh() async {
    final authState = ref.read(authControllerProvider);
    if (authState is! AuthAuthenticated ||
        authState.session.user.role != AuthSessionResponseDtoUserRole.paciente) {
      state = const AsyncData(null);
      return;
    }

    state = await AsyncValue.guard(() async {
      final repository = ref.read(notificationsRepositoryProvider);
      return repository.getMyWeeklyGoalProgress();
    });
  }

  Future<String?> setNotificationsEnabled(bool enabled) async {
    final previous = state;
    try {
      final repository = ref.read(notificationsRepositoryProvider);
      final updated = await repository.updateMyNotificationPreferences(
        enabled: enabled,
      );
      state = AsyncData(updated);
      if (enabled) {
        unawaited(
          ref
              .read(pushNotificationServiceProvider)
              .syncDeviceRegistrationForAuthenticatedUser(),
        );
      }
      return null;
    } catch (_) {
      state = previous;
      return 'Não foi possível atualizar sua preferência de notificações. Tente novamente.';
    }
  }
}

final weeklyGoalControllerProvider =
    AsyncNotifierProvider<WeeklyGoalController, WeeklyGoalProgressDto?>(
  WeeklyGoalController.new,
);
