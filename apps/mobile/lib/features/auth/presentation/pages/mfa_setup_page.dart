import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../../../../core/api/generated/api.dart';
import '../../application/auth_controller.dart';
import '../widgets/auth_form_card.dart';

class MfaSetupPage extends ConsumerStatefulWidget {
  const MfaSetupPage({super.key});

  @override
  ConsumerState<MfaSetupPage> createState() => _MfaSetupPageState();
}

class _MfaSetupPageState extends ConsumerState<MfaSetupPage> {
  final _codeController = TextEditingController();
  Future<MfaSetupResponseDto>? _setupFuture;
  bool _submitting = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _setupFuture = ref.read(authControllerProvider.notifier).startMfaSetup();
  }

  @override
  void dispose() {
    _codeController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final code = _codeController.text.replaceAll(RegExp(r'\D'), '');
    if (code.length != 6) {
      setState(() => _error = 'Digite o código de 6 dígitos do aplicativo autenticador.');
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
    final colorScheme = Theme.of(context).colorScheme;
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: AuthFormCard(
            icon: Icons.verified_user_rounded,
            title: 'Configurar verificação em duas etapas',
            subtitle:
                'Escaneie o QR Code no Google Authenticator ou Authy (ou copie a chave manual) e informe o código de 6 dígitos.',
            child: FutureBuilder<MfaSetupResponseDto>(
              future: _setupFuture,
              builder: (context, snapshot) {
                if (snapshot.connectionState == ConnectionState.waiting) {
                  return const Padding(
                    padding: EdgeInsets.symmetric(vertical: 24),
                    child: Center(child: CircularProgressIndicator()),
                  );
                }
                if (snapshot.hasError || !snapshot.hasData) {
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text(
                        'Não foi possível iniciar a configuração do MFA. Tente novamente.',
                      ),
                      const SizedBox(height: 12),
                      ElevatedButton(
                        onPressed: () {
                          setState(() {
                            _setupFuture = ref
                                .read(authControllerProvider.notifier)
                                .startMfaSetup();
                          });
                        },
                        child: const Text('Tentar novamente'),
                      ),
                    ],
                  );
                }

                final setup = snapshot.data!;
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Center(
                      child: Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: colorScheme.surface,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: colorScheme.outlineVariant),
                        ),
                        child: QrImageView(
                          data: setup.otpauthUri,
                          size: 180,
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Semantics(
                      button: true,
                      label: 'Copiar chave manual do autenticador',
                      child: OutlinedButton.icon(
                        onPressed: () async {
                          await Clipboard.setData(
                            ClipboardData(text: setup.manualEntryKey),
                          );
                          if (!context.mounted) return;
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Chave copiada para a área de transferência.'),
                            ),
                          );
                        },
                        icon: const Icon(Icons.copy_rounded),
                        label: Text(
                          'Copiar chave: ${setup.manualEntryKey}',
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    TextField(
                      key: const Key('mfa_setup_code_field'),
                      controller: _codeController,
                      keyboardType: TextInputType.number,
                      maxLength: 6,
                      decoration: InputDecoration(
                        labelText: 'Código de 6 dígitos',
                        errorText: _error,
                      ),
                      onSubmitted: (_) => _submit(),
                    ),
                    const SizedBox(height: 12),
                    Semantics(
                      button: true,
                      label: 'Confirmar código MFA',
                      child: ElevatedButton(
                        key: const Key('mfa_setup_submit_button'),
                        onPressed: _submitting ? null : _submit,
                        child: Text(
                          _submitting ? 'Validando...' : 'Ativar MFA e entrar',
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextButton(
                      onPressed: () =>
                          ref.read(authControllerProvider.notifier).logout(),
                      child: const Text('Sair da conta'),
                    ),
                  ],
                );
              },
            ),
          ),
        ),
      ),
    );
  }
}
