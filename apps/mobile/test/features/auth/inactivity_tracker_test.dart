import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/core/security/inactivity_tracker.dart';
import 'auth_test_fakes.dart';

void main() {
  group('InactivityTracker', () {
    test('mantém sessão ativa quando inatividade é menor que 30 minutos', () async {
      final storage = InMemorySessionStorage();
      var now = DateTime.utc(2026, 12, 22, 10, 0);
      var timeoutTriggered = false;

      final tracker = InactivityTracker(
        storage: storage,
        clock: () => now,
        onTimeout: () async {
          timeoutTriggered = true;
        },
      );

      await tracker.start();
      now = now.add(const Duration(minutes: 29, seconds: 59));
      final expiredOnResume = await tracker.checkOnResume();

      expect(expiredOnResume, isFalse);
      expect(timeoutTriggered, isFalse);
      tracker.dispose();
    });

    test('dispara encerramento ao retomar após 30 minutos consecutivos de inatividade', () async {
      final storage = InMemorySessionStorage();
      var now = DateTime.utc(2026, 12, 22, 10, 0);
      var timeoutTriggered = false;

      final tracker = InactivityTracker(
        storage: storage,
        clock: () => now,
        onTimeout: () async {
          timeoutTriggered = true;
        },
      );

      await tracker.start();
      now = now.add(const Duration(minutes: 30));
      final expiredOnResume = await tracker.checkOnResume();

      expect(expiredOnResume, isTrue);
      expect(timeoutTriggered, isTrue);
      tracker.dispose();
    });
  });
}
