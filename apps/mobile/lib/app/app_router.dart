import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../features/auth/application/auth_controller.dart';
import '../features/auth/domain/auth_state.dart';
import '../features/auth/presentation/pages/force_change_password_page.dart';
import '../features/auth/presentation/pages/forgot_password_page.dart';
import '../features/auth/presentation/pages/login_page.dart';
import '../features/auth/presentation/pages/role_blocked_page.dart';
import '../features/auth/presentation/pages/splash_auth_page.dart';
import '../features/auth/presentation/pages/verify_email_page.dart';
import '../features/shell/presentation/pages/patient_shell_page.dart';

class _AuthRouterRefreshNotifier extends ChangeNotifier {
  void notify() => notifyListeners();
}

/// Roteador declarativo com guards reativos ligados ao `AuthController`.
/// Impede acesso a `/shell` em qualquer estado diferente de `AuthAuthenticated`.
final appRouterProvider = Provider<GoRouter>((ref) {
  final refreshNotifier = _AuthRouterRefreshNotifier();
  ref.onDispose(refreshNotifier.dispose);

  ref.listen<MobileAuthState>(authControllerProvider, (_, _) {
    refreshNotifier.notify();
  });

  final router = GoRouter(
    initialLocation: '/splash',
    refreshListenable: refreshNotifier,
    redirect: (context, state) {
      final authState = ref.read(authControllerProvider);
      final location = state.matchedLocation;

      return switch (authState) {
        AuthChecking() || AuthNetworkError() =>
          location == '/splash' ? null : '/splash',
        AuthUnauthenticated() =>
          (location == '/login' || location == '/forgot-password')
              ? null
              : '/login',
        AuthRoleBlocked() || AuthRequiresMfaUnsupported() =>
          location == '/role-blocked' ? null : '/role-blocked',
        AuthRequiresEmailVerification() =>
          location == '/verify-email' ? null : '/verify-email',
        AuthRequiresPasswordChange() =>
          location == '/change-password' ? null : '/change-password',
        AuthAuthenticated() => location == '/shell' ? null : '/shell',
      };
    },
    routes: [
      GoRoute(
        path: '/splash',
        builder: (context, state) => const SplashAuthPage(),
      ),
      GoRoute(
        path: '/login',
        builder: (context, state) => const LoginPage(),
      ),
      GoRoute(
        path: '/forgot-password',
        builder: (context, state) => const ForgotPasswordPage(),
      ),
      GoRoute(
        path: '/verify-email',
        builder: (context, state) => const VerifyEmailPage(),
      ),
      GoRoute(
        path: '/change-password',
        builder: (context, state) => const ForceChangePasswordPage(),
      ),
      GoRoute(
        path: '/role-blocked',
        builder: (context, state) => const RoleBlockedPage(),
      ),
      GoRoute(
        path: '/shell',
        builder: (context, state) => const PatientShellPage(),
      ),
    ],
  );

  ref.onDispose(router.dispose);
  return router;
});
