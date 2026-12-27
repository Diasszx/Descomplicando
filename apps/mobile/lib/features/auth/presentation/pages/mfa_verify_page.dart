import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../application/auth_controller.dart';
import '../widgets/auth_form_card.dart';

class MfaVerifyPage extends ConsumerStatefulWidget {
  const MfaVerifyPage({super.key});

  @override
  ConsumerState<MfaVerifyPage> createState() => _MfaVerifyPageState();
}

class _MfaVerifyPageState extends ConsumerState<MfaVerifyPage> {
  final _codeController = TextEditingController();
  bool _submitting = false;
  String? _error;

  @override
  void dispose() {
    _codeController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final code = _codeController.text.replaceAll(RegExp(r'\D'), '');
    if (code.length != 6) {
      setState(() => _error = 'Informe os 6 dígitos do aplicativo autenticador.');
      return;
    }
    setState(() {
      _submitting = true;
      _error = null;
    });
    final err = await ref.read(authControllerProvider.notifier).verifyMfaCode(code);
    if (!mounted) return;
    setState(() {
      _submitting = false;
      _error = err;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: AuthFormCard(
            icon: Icons.shield_rounded,
            title: 'Verificação em duas etapas',
            subtitle:
                'Abra seu aplicativo autenticador e digite o código de 6 dígitos para acessar sua conta.',
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                TextField(
                  key: const Key('mfa_verify_code_field'),
                  controller: _codeController,
                  keyboardType: TextInputType.number,
                  maxLength: 6,
                  autofocus: true,
                  decoration: InputDecoration(
                    labelText: 'Código de 6 dígitos',
                    errorText: _error,
                  ),
                  onSubmitted: (_) => _submit(),
                ),
                const SizedBox(height: 12),
                Semantics(
                  button: true,
                  label: 'Verificar código MFA',
                  child: ElevatedButton(
                    key: const Key('mfa_verify_submit_button'),
                    onPressed: _submitting ? null : _submit,
                    child: Text(_submitting ? 'Verificando...' : 'Confirmar e entrar'),
                  ),
                ),
                const SizedBox(height: 8),
                TextButton(
                  onPressed: () => ref.read(authControllerProvider.notifier).logout(),
                  child: const Text('Trocar de conta'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
