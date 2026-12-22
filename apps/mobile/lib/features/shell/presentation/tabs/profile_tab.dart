import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/api/generated/api.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../auth/application/auth_controller.dart';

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
    final roleLabel = widget.user.role == AuthSessionResponseDtoUserRole.paciente
        ? 'Paciente'
        : 'Usuário Autônomo';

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
        const SizedBox(height: 20),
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
