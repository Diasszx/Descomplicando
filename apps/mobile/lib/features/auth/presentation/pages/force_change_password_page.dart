import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../application/auth_controller.dart';
import '../../domain/auth_validators.dart';
import '../widgets/auth_form_card.dart';

/// Fluxo obrigatório de definição de nova senha pessoal no primeiro acesso (`US2` / `FR-004`).
class ForceChangePasswordPage extends ConsumerStatefulWidget {
  const ForceChangePasswordPage({super.key});

  @override
  ConsumerState<ForceChangePasswordPage> createState() =>
      _ForceChangePasswordPageState();
}

class _ForceChangePasswordPageState
    extends ConsumerState<ForceChangePasswordPage> {
  final _formKey = GlobalKey<FormState>();
  final _currentPasswordController = TextEditingController();
  final _newPasswordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();

  bool _obscureCurrent = true;
  bool _obscureNew = true;
  bool _obscureConfirm = true;
  bool _isSubmitting = false;
  String? _errorMessage;

  @override
  void dispose() {
    _currentPasswordController.dispose();
    _newPasswordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  Future<void> _handleSubmit() async {
    if (_isSubmitting) return;
    final form = _formKey.currentState;
    if (form == null || !form.validate()) {
      return;
    }

    setState(() {
      _isSubmitting = true;
      _errorMessage = null;
    });

    final error = await ref
        .read(authControllerProvider.notifier)
        .completeForcePasswordChange(
          currentPassword: _currentPasswordController.text,
          newPassword: _newPasswordController.text,
        );

    if (!mounted) return;
    setState(() {
      _isSubmitting = false;
      _errorMessage = error;
    });
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final newPassword = _newPasswordController.text;
    final currentPassword = _currentPasswordController.text;

    return Scaffold(
      body: SafeArea(
        child: AuthFormCard(
          icon: Icons.lock_reset_rounded,
          title: 'Crie sua nova senha pessoal',
          subtitle:
              'Para proteger sua conta, substitua a senha temporária criada pelo seu fonoaudiólogo antes de iniciar os jogos.',
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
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
                TextFormField(
                  key: const Key('change_current_password_field'),
                  controller: _currentPasswordController,
                  enabled: !_isSubmitting,
                  obscureText: _obscureCurrent,
                  onChanged: (_) => setState(() {}),
                  validator: AuthValidators.validateCurrentPassword,
                  decoration: InputDecoration(
                    labelText: 'Senha temporária atual',
                    prefixIcon: const Icon(Icons.key_outlined),
                    border: const OutlineInputBorder(),
                    suffixIcon: IconButton(
                      constraints: const BoxConstraints(
                        minWidth: 48,
                        minHeight: 48,
                      ),
                      tooltip: _obscureCurrent
                          ? 'Mostrar senha atual'
                          : 'Ocultar senha atual',
                      onPressed: () {
                        setState(() => _obscureCurrent = !_obscureCurrent);
                      },
                      icon: Icon(
                        _obscureCurrent
                            ? Icons.visibility_outlined
                            : Icons.visibility_off_outlined,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  key: const Key('change_new_password_field'),
                  controller: _newPasswordController,
                  enabled: !_isSubmitting,
                  obscureText: _obscureNew,
                  onChanged: (_) => setState(() {}),
                  validator: (value) => AuthValidators.validateNewPassword(
                    value,
                    currentPassword: _currentPasswordController.text,
                  ),
                  decoration: InputDecoration(
                    labelText: 'Nova senha pessoal',
                    prefixIcon: const Icon(Icons.lock_outline_rounded),
                    border: const OutlineInputBorder(),
                    suffixIcon: IconButton(
                      constraints: const BoxConstraints(
                        minWidth: 48,
                        minHeight: 48,
                      ),
                      tooltip: _obscureNew
                          ? 'Mostrar nova senha'
                          : 'Ocultar nova senha',
                      onPressed: () {
                        setState(() => _obscureNew = !_obscureNew);
                      },
                      icon: Icon(
                        _obscureNew
                            ? Icons.visibility_outlined
                            : Icons.visibility_off_outlined,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  key: const Key('change_confirm_password_field'),
                  controller: _confirmPasswordController,
                  enabled: !_isSubmitting,
                  obscureText: _obscureConfirm,
                  validator: (value) => AuthValidators.validateConfirmPassword(
                    value,
                    newPassword: _newPasswordController.text,
                  ),
                  onFieldSubmitted: (_) => _handleSubmit(),
                  decoration: InputDecoration(
                    labelText: 'Confirmar nova senha',
                    prefixIcon: const Icon(Icons.verified_user_outlined),
                    border: const OutlineInputBorder(),
                    suffixIcon: IconButton(
                      constraints: const BoxConstraints(
                        minWidth: 48,
                        minHeight: 48,
                      ),
                      tooltip: _obscureConfirm
                          ? 'Mostrar confirmação'
                          : 'Ocultar confirmação',
                      onPressed: () {
                        setState(() => _obscureConfirm = !_obscureConfirm);
                      },
                      icon: Icon(
                        _obscureConfirm
                            ? Icons.visibility_outlined
                            : Icons.visibility_off_outlined,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                _PasswordRuleItem(
                  label: 'Pelo menos 8 caracteres',
                  satisfied: AuthValidators.hasMinLength(newPassword),
                ),
                _PasswordRuleItem(
                  label: 'Pelo menos uma letra maiúscula',
                  satisfied: AuthValidators.hasUpperCase(newPassword),
                ),
                _PasswordRuleItem(
                  label: 'Pelo menos uma letra minúscula',
                  satisfied: AuthValidators.hasLowerCase(newPassword),
                ),
                _PasswordRuleItem(
                  label: 'Diferente da senha temporária',
                  satisfied: AuthValidators.isDifferentFromCurrent(
                    newPassword,
                    currentPassword,
                  ),
                ),
                const SizedBox(height: 20),
                Semantics(
                  button: true,
                  label: 'Salvar nova senha',
                  child: ElevatedButton(
                    key: const Key('change_password_submit_button'),
                    onPressed: _isSubmitting ? null : _handleSubmit,
                    child: _isSubmitting
                        ? const SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Text('Salvar nova senha'),
                  ),
                ),
                const SizedBox(height: 8),
                TextButton(
                  style: TextButton.styleFrom(
                    minimumSize: const Size(48, 48),
                  ),
                  onPressed: _isSubmitting
                      ? null
                      : () => ref.read(authControllerProvider.notifier).logout(),
                  child: const Text('Sair'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _PasswordRuleItem extends StatelessWidget {
  const _PasswordRuleItem({
    required this.label,
    required this.satisfied,
  });

  final String label;
  final bool satisfied;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final color =
        satisfied ? colorScheme.primary : colorScheme.onSurfaceVariant;

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        children: [
          Icon(
            satisfied
                ? Icons.check_circle_rounded
                : Icons.radio_button_unchecked_rounded,
            size: 18,
            color: color,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              label,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: color,
                  ),
            ),
          ),
        ],
      ),
    );
  }
}
