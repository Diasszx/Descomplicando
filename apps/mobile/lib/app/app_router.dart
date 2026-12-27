import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../features/ai_connections/presentation/pages/ai_connections_page.dart';
import '../features/auth/application/auth_controller.dart';
import '../features/auth/domain/auth_state.dart';
import '../features/auth/presentation/pages/force_change_password_page.dart';
import '../features/auth/presentation/pages/forgot_password_page.dart';
import '../features/auth/presentation/pages/login_page.dart';
import '../features/auth/presentation/pages/mfa_setup_page.dart';
import '../features/auth/presentation/pages/mfa_verify_page.dart';
import '../features/auth/presentation/pages/role_blocked_page.dart';
import '../features/auth/presentation/pages/splash_auth_page.dart';
import '../features/auth/presentation/pages/verify_email_page.dart';
import '../features/games/presentation/pages/game_detail_page.dart';
import '../features/games/presentation/pages/game_play_page.dart';
import '../features/shell/presentation/pages/patient_shell_page.dart';
import '../features/shell/presentation/pages/professional_shell_page.dart';
import '../core/api/generated/api.dart';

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
        AuthRoleBlocked() =>
          location == '/role-blocked' ? null : '/role-blocked',
        AuthRequiresEmailVerification() =>
          location == '/verify-email' ? null : '/verify-email',
        AuthRequiresPasswordChange() =>
          location == '/change-password' ? null : '/change-password',
        AuthRequiresMfaSetup() =>
          location == '/mfa/setup' ? null : '/mfa/setup',
        AuthRequiresMfaVerify() =>
          location == '/mfa/verify' ? null : '/mfa/verify',
        AuthAuthenticated() => (location == '/shell' ||
                location == '/conexoes-ia' ||
                location.startsWith('/games/'))
            ? null
            : '/shell',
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
        path: '/mfa/setup',
        builder: (context, state) => const MfaSetupPage(),
      ),
      GoRoute(
        path: '/mfa/verify',
        builder: (context, state) => const MfaVerifyPage(),
      ),
      GoRoute(
        path: '/role-blocked',
        builder: (context, state) => const RoleBlockedPage(),
      ),
      GoRoute(
        path: '/shell',
        builder: (context, state) {
          final authState = ref.read(authControllerProvider);
          if (authState is AuthAuthenticated &&
              authState.session.user.role ==
                  AuthSessionResponseDtoUserRole.profissional) {
            return const ProfessionalShellPage();
          }
          return const PatientShellPage();
        },
      ),
      GoRoute(
        path: '/conexoes-ia',
        builder: (context, state) => const AiConnectionsPage(),
      ),
      GoRoute(
        path: '/games/:slug',
        builder: (context, state) {
          final slug = state.pathParameters['slug'] ?? '';
          return GameDetailPage(slug: slug);
        },
      ),
      GoRoute(
        path: '/games/:slug/play',
        builder: (context, state) {
          final slug = state.pathParameters['slug'] ?? '';
          final levelId = state.uri.queryParameters['levelId'];
          final args = state.extra is GamePlayRouteArgs
              ? state.extra! as GamePlayRouteArgs
              : null;
          return GamePlayPage(
            slug: slug,
            levelId: levelId,
            routeArgs: args,
          );
        },
      ),
    ],
  );

  ref.onDispose(router.dispose);
  return router;
});
