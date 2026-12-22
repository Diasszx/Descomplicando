import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../application/auth_controller.dart';
import '../../domain/auth_state.dart';
import '../widgets/auth_form_card.dart';

/// Tela de bloqueio para contas com e-mail ainda não verificado (`FR-005`).
class VerifyEmailPage extends ConsumerStatefulWidget {
  const VerifyEmailPage({super.key});

  @override
  ConsumerState<VerifyEmailPage> createState() => _VerifyEmailPageState();
}

class _VerifyEmailPageState extends ConsumerState<VerifyEmailPage> {
  bool _isBusy = false;
  String? _feedbackMessage;
  bool _isError = false;

  Future<void> _handleResend() async {
    if (_isBusy) return;
    setState(() {
      _isBusy = true;
      _feedbackMessage = null;
    });

    final error =
        await ref.read(authControllerProvider.notifier).resendEmailVerification();

    if (!mounted) return;
    setState(() {
      _isBusy = false;
      _isError = error != null;
      _feedbackMessage = error ??
          'Enviamos um novo link de confirmação para o seu e-mail.';
    });
  }

  Future<void> _handleCheckNow() async {
    if (_isBusy) return;
    setState(() {
      _isBusy = true;
      _feedbackMessage = null;
    });

    final error = await ref
        .read(authControllerProvider.notifier)
        .checkEmailVerificationNow();

    if (!mounted) return;
    setState(() {
      _isBusy = false;
      _isError = error != null;
      _feedbackMessage = error;
    });
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authControllerProvider);
    final colorScheme = Theme.of(context).colorScheme;
    final email = switch (authState) {
      AuthRequiresEmailVerification(:final session) => session.user.email,
      _ => '',
    };

    return Scaffold(
      body: SafeArea(
        child: AuthFormCard(
          icon: Icons.mark_email_unread_outlined,
          title: 'Confirme seu e-mail',
          subtitle: email.isNotEmpty
              ? 'Antes de entrar nos jogos, confirme o endereço $email clicando no link enviado para sua caixa de entrada.'
              : 'Antes de entrar nos jogos, confirme seu endereço de e-mail clicando no link enviado para sua caixa de entrada.',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (_feedbackMessage != null) ...[
                Semantics(
                  liveRegion: true,
                  child: Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: _isError
                          ? colorScheme.errorContainer
                          : colorScheme.primary.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      _feedbackMessage!,
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            color: _isError
                                ? colorScheme.onErrorContainer
                                : colorScheme.onSurface,
                          ),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
              ],
              ElevatedButton(
                onPressed: _isBusy ? null : _handleCheckNow,
                child: const Text('Já confirmei meu e-mail'),
              ),
              const SizedBox(height: 12),
              OutlinedButton(
                style: OutlinedButton.styleFrom(
                  minimumSize: const Size(48, 48),
                ),
                onPressed: _isBusy ? null : _handleResend,
                child: const Text('Reenviar e-mail de confirmação'),
              ),
              const SizedBox(height: 12),
              TextButton(
                style: TextButton.styleFrom(
                  minimumSize: const Size(48, 48),
                ),
                onPressed: _isBusy
                    ? null
                    : () => ref.read(authControllerProvider.notifier).logout(),
                child: const Text('Sair'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
