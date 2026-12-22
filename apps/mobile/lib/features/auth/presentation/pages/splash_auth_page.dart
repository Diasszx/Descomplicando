import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../application/auth_controller.dart';
import '../../domain/auth_state.dart';
import '../widgets/auth_form_card.dart';

/// Tela inicial de validação silenciosa de sessão (`GET /auth/me`).
/// Exibe carregamento acessível ou estado de erro com opções de tentar novamente e sair.
class SplashAuthPage extends ConsumerWidget {
  const SplashAuthPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authControllerProvider);
    final colorScheme = Theme.of(context).colorScheme;
    final disableAnimations = MediaQuery.of(context).disableAnimations;

    return Scaffold(
      body: SafeArea(
        child: switch (authState) {
          AuthNetworkError(:final message) => AuthFormCard(
              icon: Icons.wifi_off_rounded,
              title: 'Não foi possível conectar',
              subtitle: message,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Semantics(
                    button: true,
                    label: 'Tentar conectar novamente',
                    child: ElevatedButton.icon(
                      onPressed: () {
                        ref.read(authControllerProvider.notifier).bootstrap();
                      },
                      icon: const Icon(Icons.refresh_rounded),
                      label: const Text('Tentar novamente'),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Semantics(
                    button: true,
                    label: 'Sair e trocar de conta',
                    child: OutlinedButton(
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size(48, 48),
                      ),
                      onPressed: () {
                        ref
                            .read(authControllerProvider.notifier)
                            .logout(notifyBackend: false);
                      },
                      child: const Text('Sair / Trocar de conta'),
                    ),
                  ),
                ],
              ),
            ),
          _ => AuthFormCard(
              icon: Icons.sports_esports_rounded,
              title: 'FonoGames',
              subtitle: 'Verificando sua sessão com segurança...',
              child: Center(
                child: Semantics(
                  label: 'Carregando sessão',
                  child: disableAnimations
                      ? Icon(
                          Icons.hourglass_top_rounded,
                          size: 32,
                          color: colorScheme.primary,
                        )
                      : CircularProgressIndicator(
                          color: colorScheme.primary,
                        ),
                ),
              ),
            ),
        },
      ),
    );
  }
}
