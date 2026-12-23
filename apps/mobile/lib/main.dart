import 'dart:async';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'app/app_router.dart';
import 'core/api/api_providers.dart';
import 'core/config/firebase_bootstrap.dart';
import 'core/notifications/push_notification_service.dart';
import 'core/security/inactivity_tracker.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/application/auth_controller.dart';
import 'features/auth/domain/auth_state.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeFirebaseSafely();
  if (Firebase.apps.isNotEmpty) {
    FirebaseMessaging.onBackgroundMessage(
      fonoFirebaseMessagingBackgroundHandler,
    );
  }
  runApp(const ProviderScope(child: FonoGamesApp()));
}

class FonoGamesApp extends ConsumerStatefulWidget {
  const FonoGamesApp({super.key});

  @override
  ConsumerState<FonoGamesApp> createState() => _FonoGamesAppState();
}

class _FonoGamesAppState extends ConsumerState<FonoGamesApp>
    with WidgetsBindingObserver {
  InactivityTracker? _inactivityTracker;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    unawaited(
      ref.read(pushNotificationServiceProvider).initialize(
            onNotificationTap: () {
              final authState = ref.read(authControllerProvider);
              if (authState is AuthAuthenticated) {
                ref.read(appRouterProvider).go('/shell');
              }
            },
          ),
    );
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _inactivityTracker?.dispose();
    super.dispose();
  }

  InactivityTracker _ensureTracker() {
    return _inactivityTracker ??= InactivityTracker(
      storage: ref.read(sessionStorageProvider),
      onTimeout: () =>
          ref.read(authControllerProvider.notifier).handleInactivityTimeout(),
    );
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      unawaited(_inactivityTracker?.checkOnResume());
      if (ref.read(authControllerProvider) is AuthAuthenticated) {
        unawaited(
          ref
              .read(pushNotificationServiceProvider)
              .syncDeviceRegistrationForAuthenticatedUser(),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    ref.listen<MobileAuthState>(authControllerProvider, (previous, next) {
      final tracker = _ensureTracker();
      if (next.hasActiveSession) {
        if (previous == null || !previous.hasActiveSession) {
          unawaited(tracker.start());
        }
      } else {
        tracker.stop();
      }

      if (next is AuthAuthenticated && previous is! AuthAuthenticated) {
        unawaited(
          ref
              .read(pushNotificationServiceProvider)
              .syncDeviceRegistrationForAuthenticatedUser(),
        );
      }
    });

    final router = ref.watch(appRouterProvider);

    return Listener(
      behavior: HitTestBehavior.translucent,
      onPointerDown: (_) {
        unawaited(_inactivityTracker?.recordActivity());
      },
      child: MaterialApp.router(
        title: 'FonoGames',
        debugShowCheckedModeBanner: false,
        theme: FonoTheme.light(),
        routerConfig: router,
      ),
    );
  }
}
