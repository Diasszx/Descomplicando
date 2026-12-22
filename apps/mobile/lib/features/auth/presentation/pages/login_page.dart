import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/fono_gamified_button.dart';
import '../../application/auth_controller.dart';
import '../../domain/auth_state.dart';
import '../../domain/auth_validators.dart';
import '../widgets/auth_form_card.dart';

class LoginPage extends ConsumerStatefulWidget {
  const LoginPage({super.key});

  @override
  ConsumerState<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends ConsumerState<LoginPage> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();

  bool _obscurePassword = true;
  bool _isSubmitting = false;
  bool _isGoogleSubmitting = false;
  bool _isBiometricSubmitting = false;
  String? _errorMessage;

  bool get _isBusy =>
      _isSubmitting || _isGoogleSubmitting || _isBiometricSubmitting;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _handleSubmit() async {
    if (_isBusy) return;
    final form = _formKey.currentState;
    if (form == null || !form.validate()) {
      return;
    }

    setState(() {
      _isSubmitting = true;
      _errorMessage = null;
    });

    final error = await ref.read(authControllerProvider.notifier).login(
          email: _emailController.text,
          password: _passwordController.text,
        );

    if (!mounted) return;
    setState(() {
      _isSubmitting = false;
      _errorMessage = error;
    });
  }

  Future<void> _handleGoogleSignIn() async {
    if (_isBusy) return;
    setState(() {
      _isGoogleSubmitting = true;
      _errorMessage = null;
    });

    final error =
        await ref.read(authControllerProvider.notifier).loginWithGoogle();

    if (!mounted) return;
    setState(() {
      _isGoogleSubmitting = false;
      _errorMessage = error;
    });
  }

  Future<void> _handleBiometricSignIn() async {
    if (_isBusy) return;
    setState(() {
      _isBiometricSubmitting = true;
      _errorMessage = null;
    });

    final error =
        await ref.read(authControllerProvider.notifier).loginWithBiometric();

    if (!mounted) return;
    setState(() {
      _isBiometricSubmitting = false;
      _errorMessage = error;
    });
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authControllerProvider);
    final biometricAsync = ref.watch(biometricStatusProvider);
    final biometricStatus = biometricAsync.asData?.value;
    final enrolledBiometric =
        (biometricStatus != null && biometricStatus.isAvailable)
            ? biometricStatus.enrollment
            : null;
    final colorScheme = Theme.of(context).colorScheme;
    final fonoTheme = context.fonoTheme;
    final noticeMessage = switch (authState) {
      AuthUnauthenticated(:final noticeMessage) => noticeMessage,
      _ => null,
    };

    return Scaffold(
      body: SafeArea(
        child: AuthFormCard(
          icon: Icons.sports_esports_rounded,
          title: 'Entrar na FonoGames',
          subtitle:
              'Acesse com o e-mail e a senha da sua conta de paciente ou usuário autônomo.',
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (noticeMessage != null && noticeMessage.isNotEmpty) ...[
                  Semantics(
                    liveRegion: true,
                    child: Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: colorScheme.primary.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: colorScheme.outline),
                      ),
                      child: Text(
                        noticeMessage,
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              color: colorScheme.onSurface,
                            ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                ],
                if (_errorMessage != null) ...[
                  Semantics(
                    liveRegion: true,
                    child: Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: colorScheme.errorContainer,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        _errorMessage!,
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              color: colorScheme.onErrorContainer,
                            ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                ],
                if (enrolledBiometric != null) ...[
                  Semantics(
                    button: true,
                    label:
                        'Entrar com digital na conta ${enrolledBiometric.email}',
                    child: Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: fonoTheme.brandLightSubtle,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: fonoTheme.brandLight.withValues(alpha: 0.45),
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Text(
                            enrolledBiometric.displayName,
                            textAlign: TextAlign.center,
                            style: Theme.of(context)
                                .textTheme
                                .titleSmall
                                ?.copyWith(
                                  fontWeight: FontWeight.w700,
                                  color: colorScheme.onSurface,
                                ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            enrolledBiometric.email,
                            textAlign: TextAlign.center,
                            style: Theme.of(context)
                                .textTheme
                                .bodySmall
                                ?.copyWith(
                                  color: colorScheme.onSurfaceVariant,
                                ),
                          ),
                          const SizedBox(height: 12),
                          FilledButton.icon(
                            key: const Key('login_biometric_button'),
                            style: FilledButton.styleFrom(
                              minimumSize: const Size(48, 48),
                            ),
                            onPressed:
                                _isBusy ? null : _handleBiometricSignIn,
                            icon: _isBiometricSubmitting
                                ? SizedBox(
                                    width: 18,
                                    height: 18,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: colorScheme.onPrimary,
                                    ),
                                  )
                                : const Icon(Icons.fingerprint_rounded),
                            label: Text(
                              _isBiometricSubmitting
                                  ? 'Verificando digital...'
                                  : 'Entrar com digital',
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                ],
                TextFormField(
                  key: const Key('login_email_field'),
                  controller: _emailController,
                  enabled: !_isBusy,
                  keyboardType: TextInputType.emailAddress,
                  textInputAction: TextInputAction.next,
                  autofillHints: const [AutofillHints.email],
                  validator: AuthValidators.validateEmail,
                  decoration: const InputDecoration(
                    labelText: 'E-mail',
                    hintText: 'seuemail@exemplo.com',
                    prefixIcon: Icon(Icons.email_outlined),
                  ),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  key: const Key('login_password_field'),
                  controller: _passwordController,
                  enabled: !_isSubmitting,
                  obscureText: _obscurePassword,
                  textInputAction: TextInputAction.done,
                  autofillHints: const [AutofillHints.password],
                  validator: AuthValidators.validateLoginPassword,
                  onFieldSubmitted: (_) => _handleSubmit(),
                  decoration: InputDecoration(
                    labelText: 'Senha',
                    prefixIcon: const Icon(Icons.lock_outline_rounded),
                    suffixIcon: IconButton(
                      constraints: const BoxConstraints(
                        minWidth: 48,
                        minHeight: 48,
                      ),
                      tooltip: _obscurePassword
                          ? 'Mostrar senha'
                          : 'Ocultar senha',
                      onPressed: () {
                        setState(() {
                          _obscurePassword = !_obscurePassword;
                        });
                      },
                      icon: Icon(
                        _obscurePassword
                            ? Icons.visibility_outlined
                            : Icons.visibility_off_outlined,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton(
                    style: TextButton.styleFrom(
                      minimumSize: const Size(48, 48),
                    ),
                    onPressed: _isSubmitting
                        ? null
                        : () => context.push('/forgot-password'),
                    child: const Text('Esqueci minha senha'),
                  ),
                ),
                const SizedBox(height: 12),
                FonoGamifiedButton(
                  key: const Key('login_submit_button'),
                  semanticLabel: 'Entrar na conta',
                  onPressed: _isBusy ? null : _handleSubmit,
                  child: _isSubmitting
                      ? SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: colorScheme.onPrimary,
                          ),
                        )
                      : const Text('Entrar'),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(child: Divider(color: colorScheme.outline)),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      child: Text(
                        'ou',
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                              color: colorScheme.onSurfaceVariant,
                            ),
                      ),
                    ),
                    Expanded(child: Divider(color: colorScheme.outline)),
                  ],
                ),
                const SizedBox(height: 16),
                Semantics(
                  button: true,
                  label: 'Continuar com conta Google',
                  child: OutlinedButton.icon(
                    key: const Key('login_google_button'),
                    style: OutlinedButton.styleFrom(
                      minimumSize: const Size(48, 50),
                    ),
                    onPressed: _isBusy ? null : _handleGoogleSignIn,
                    icon: _isGoogleSubmitting
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Icon(Icons.g_mobiledata_rounded, size: 28),
                    label: Text(
                      _isGoogleSubmitting
                          ? 'Conectando com Google...'
                          : 'Continuar com Google',
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
