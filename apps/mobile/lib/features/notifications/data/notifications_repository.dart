import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api/api_providers.dart';
import '../../../core/api/generated/api.dart';

class NotificationsRepository {
  NotificationsRepository(this._client);

  final NotificationsClient _client;

  Future<RegisterNotificationDeviceResponseDto> registerAndroidDevice({
    required String token,
    String? deviceLabel,
  }) {
    return _client.registerNotificationDevice(
      body: RegisterNotificationDeviceRequestDto(
        token: token,
        platform: RegisterNotificationDeviceRequestDtoPlatform.android,
        deviceLabel: deviceLabel,
      ),
    );
  }

  Future<void> unregisterDevice({required String token}) {
    return _client.unregisterNotificationDevice(
      body: UnregisterNotificationDeviceRequestDto(token: token),
    );
  }

  Future<WeeklyGoalProgressDto> getMyWeeklyGoalProgress() {
    return _client.getMyWeeklyGoalProgress();
  }

  Future<WeeklyGoalProgressDto> updateMyNotificationPreferences({
    required bool enabled,
  }) {
    return _client.updateMyNotificationPreferences(
      body: UpdateNotificationPreferencesRequestDto(
        patientNotificationsEnabled: enabled,
      ),
    );
  }
}

final notificationsRepositoryProvider = Provider<NotificationsRepository>((ref) {
  return NotificationsRepository(ref.watch(notificationsClientProvider));
});
