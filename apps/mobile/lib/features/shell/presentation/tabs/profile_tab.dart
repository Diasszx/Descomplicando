import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/api/generated/api.dart';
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

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final roleLabel = widget.user.role == AuthSessionResponseDtoUserRole.paciente
        ? 'Paciente'
        : 'Usuário Autônomo';

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          'Meu perfil',
          style: theme.textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w700,
            color: colorScheme.onSurface,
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
                    CircleAvatar(
                      radius: 26,
                      backgroundColor: colorScheme.primary.withValues(alpha: 0.14),
                      child: Icon(
                        Icons.person_rounded,
                        color: colorScheme.primary,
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
              minimumSize: const Size(48, 48),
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
