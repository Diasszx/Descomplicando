import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'app/app_router.dart';
import 'core/api/api_providers.dart';
import 'core/config/firebase_bootstrap.dart';
import 'core/security/inactivity_tracker.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/application/auth_controller.dart';
import 'features/auth/domain/auth_state.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeFirebaseSafely();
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
