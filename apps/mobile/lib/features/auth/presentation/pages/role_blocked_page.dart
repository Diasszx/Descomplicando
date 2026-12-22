import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../application/auth_controller.dart';
import '../../domain/auth_error_mapper.dart';
import '../../domain/auth_state.dart';
import '../widgets/auth_form_card.dart';

/// Tela de bloqueio orientativo para perfis `ADMIN`/`PROFISSIONAL` (`US3`)
/// e para contas com MFA opcional ativo pela web.
class RoleBlockedPage extends ConsumerWidget {
  const RoleBlockedPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authControllerProvider);

    final (title, message) = switch (authState) {
      AuthRoleBlocked(:final message) => (
          'Acesso pelo portal web',
          message,
        ),
      AuthRequiresMfaUnsupported(:final message) => (
          'Verificação em duas etapas ativa',
          message,
        ),
      _ => (
          'Acesso restrito no aplicativo',
          AuthErrorMapper.roleBlockedMessage,
        ),
    };

    return Scaffold(
      body: SafeArea(
        child: AuthFormCard(
          icon: Icons.desktop_windows_rounded,
          title: title,
          subtitle: message,
          child: Semantics(
            button: true,
            label: 'Voltar para o login',
            child: ElevatedButton(
              key: const Key('role_blocked_back_button'),
              onPressed: () {
                ref.read(authControllerProvider.notifier).returnToLogin();
              },
              child: const Text('Voltar para o login'),
            ),
          ),
        ),
      ),
    );
  }
}
