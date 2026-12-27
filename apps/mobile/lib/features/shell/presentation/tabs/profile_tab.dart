import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/api/generated/api.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../auth/application/auth_controller.dart';
import '../../../notifications/application/weekly_goal_controller.dart';
import '../../../notifications/presentation/widgets/notification_opt_in_tile.dart';

class ProfileTab extends ConsumerStatefulWidget {
  const ProfileTab({
    super.key,
    required this.user,
  });

  final AuthSessionResponseDtoUser user;

  @override
  ConsumerState<ProfileTab> createState() => _ProfileTabState();
}

class _ProfileTabState extends ConsumerState<ProfileTab> {
  bool _isLoggingOut = false;
  bool _isTogglingBiometric = false;
  bool _isTogglingNotifications = false;

  Future<void> _handleToggleNotifications(bool enable) async {
    if (_isTogglingNotifications) return;
    setState(() => _isTogglingNotifications = true);
    final error = await ref
        .read(weeklyGoalControllerProvider.notifier)
        .setNotificationsEnabled(enable);
    if (!mounted) return;
    setState(() => _isTogglingNotifications = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          error ??
              (enable
                  ? 'Lembretes da meta semanal ativados!'
                  : 'Lembretes da meta semanal desativados neste app.'),
        ),
      ),
    );
  }

  Future<void> _handleToggleBiometric(bool enable) async {
    if (_isTogglingBiometric) return;
    setState(() => _isTogglingBiometric = true);
    final notifier = ref.read(authControllerProvider.notifier);
    final error = enable
        ? await notifier.enableBiometricLogin()
        : await notifier.disableBiometricLogin();
    if (!mounted) return;
    setState(() => _isTogglingBiometric = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          error ??
              (enable
                  ? 'Acesso rápido com digital ativado!'
                  : 'Acesso rápido com digital desativado.'),
        ),
      ),
    );
  }

  Future<void> _handleLogout() async {
    if (_isLoggingOut) return;
    setState(() => _isLoggingOut = true);
    await ref.read(authControllerProvider.notifier).logout();
    if (!mounted) return;
    setState(() => _isLoggingOut = false);
  }

  String _getInitials(String name) {
    final parts = name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty).toList();
    if (parts.isEmpty) return 'F';
    if (parts.length == 1) {
      final single = parts.first;
      return single.substring(0, single.length >= 2 ? 2 : 1).toUpperCase();
    }
    return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final fonoTheme = context.fonoTheme;
    final roleLabel = switch (widget.user.role) {
      AuthSessionResponseDtoUserRole.paciente => 'Paciente',
      AuthSessionResponseDtoUserRole.profissional => 'Profissional',
      _ => 'Usuário Autônomo',
    };

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          'Meu perfil',
          style: theme.textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w800,
            color: colorScheme.onSurface,
            letterSpacing: -0.3,
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      width: 56,
                      height: 56,
                      decoration: BoxDecoration(
                        color: fonoTheme.brandLightSubtle,
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: fonoTheme.brandLight.withValues(alpha: 0.4),
                          width: 2,
                        ),
                      ),
                      alignment: Alignment.center,
                      child: Text(
                        _getInitials(widget.user.name),
                        style: theme.textTheme.titleMedium?.copyWith(
                          color: colorScheme.primary,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            widget.user.name,
                            style: theme.textTheme.titleMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: colorScheme.onSurface,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            widget.user.email,
                            style: theme.textTheme.bodyMedium?.copyWith(
                              color: colorScheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Chip(
                  avatar: Icon(
                    Icons.verified_user_rounded,
                    size: 16,
                    color: colorScheme.primary,
                  ),
                  label: Text('Modo: $roleLabel'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        if (widget.user.role == AuthSessionResponseDtoUserRole.paciente)
          ref.watch(weeklyGoalControllerProvider).maybeWhen(
                data: (progress) {
                  if (progress == null) {
                    return const SizedBox.shrink();
                  }
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 16),
                    child: NotificationOptInTile(
                      enabled: progress.patientNotificationsEnabled,
                      isBusy: _isTogglingNotifications,
                      onChanged: _handleToggleNotifications,
                    ),
                  );
                },
                orElse: () => const SizedBox.shrink(),
              ),
        ref.watch(biometricStatusProvider).maybeWhen(
              data: (bio) {
                if (!bio.isAvailable) {
                  return const SizedBox.shrink();
                }
                final isEnabled = bio.isEnabledForUser(widget.user.id);
                return Padding(
                  padding: const EdgeInsets.only(bottom: 16),
                  child: Card(
                    child: Semantics(
                      label: 'Configurar acesso rápido com digital',
                      child: SwitchListTile(
                        key: const Key('profile_biometric_switch'),
                        secondary: Icon(
                          Icons.fingerprint_rounded,
                          color: colorScheme.primary,
                        ),
                        title: const Text('Acesso rápido com digital'),
                        subtitle: Text(
                          isEnabled
                              ? 'Ativo neste aparelho para reentrada rápida.'
                              : 'Use sua digital para entrar sem digitar a senha.',
                        ),
                        value: isEnabled,
                        onChanged: _isTogglingBiometric
                            ? null
                            : _handleToggleBiometric,
                      ),
                    ),
                  ),
                );
              },
              orElse: () => const SizedBox.shrink(),
            ),
        Padding(
          padding: const EdgeInsets.only(bottom: 16),
          child: Card(
            child: Semantics(
              button: true,
              label: 'Gerenciar Conexões de IA',
              child: ListTile(
                key: const Key('profile_ai_connections_tile'),
                leading: Icon(
                  Icons.auto_awesome_rounded,
                  color: colorScheme.primary,
                ),
                title: const Text('Conexões de IA (MCP)'),
                subtitle: const Text(
                  'Veja assistentes conectados, histórico de 90 dias e revogue acessos.',
                ),
                trailing: const Icon(Icons.chevron_right_rounded),
                onTap: () => context.push('/conexoes-ia'),
              ),
            ),
          ),
        ),
        Semantics(
          button: true,
          label: 'Sair da conta com segurança',
          child: OutlinedButton.icon(
            key: const Key('profile_logout_button'),
            style: OutlinedButton.styleFrom(
              minimumSize: const Size(48, 50),
              foregroundColor: colorScheme.error,
              side: BorderSide(color: colorScheme.error.withValues(alpha: 0.35)),
            ),
            onPressed: _isLoggingOut ? null : _handleLogout,
            icon: const Icon(Icons.logout_rounded),
            label: Text(_isLoggingOut ? 'Saindo...' : 'Sair'),
          ),
        ),
      ],
    );
  }
}
