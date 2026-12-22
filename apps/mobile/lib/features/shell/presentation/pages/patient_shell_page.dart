import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../auth/application/auth_controller.dart';
import '../../../auth/domain/auth_state.dart';
import '../../../auth/presentation/widgets/biometric_opt_in_dialog.dart';
import '../tabs/games_tab.dart';
import '../tabs/profile_tab.dart';
import '../tabs/progress_tab.dart';

/// Shell inicial do usuário autenticado (`US4` / `FR-010`) com abas Jogos, Progresso e Perfil.
/// Segue a arquitetura de Topbar escura (`#2D3F54`) e navegação inferior com tokens semânticos.
class PatientShellPage extends ConsumerStatefulWidget {
  const PatientShellPage({super.key});

  @override
  ConsumerState<PatientShellPage> createState() => _PatientShellPageState();
}

class _PatientShellPageState extends ConsumerState<PatientShellPage> {
  int _selectedIndex = 0;
  bool _biometricDialogOpen = false;

  Future<void> _promptBiometricOptIn() async {
    if (_biometricDialogOpen || !mounted) {
      return;
    }
    _biometricDialogOpen = true;
    try {
      final accepted = await showBiometricOptInDialog(context);
      if (!mounted) return;
      if (accepted) {
        final error = await ref
            .read(authControllerProvider.notifier)
            .enableBiometricLogin();
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              error ?? 'Acesso rápido com digital ativado neste aparelho!',
            ),
          ),
        );
      } else {
        await ref
            .read(authControllerProvider.notifier)
            .dismissBiometricPrompt();
      }
    } finally {
      _biometricDialogOpen = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authControllerProvider);
    if (authState is! AuthAuthenticated) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    if (authState.pendingBiometricPrompt && !_biometricDialogOpen) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          _promptBiometricOptIn();
        }
      });
    }

    final user = authState.session.user;
    final colorScheme = Theme.of(context).colorScheme;
    final fonoTheme = context.fonoTheme;

    return Scaffold(
      appBar: AppBar(
        title: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                color: colorScheme.primary,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(
                  color: fonoTheme.brandLight.withValues(alpha: 0.45),
                ),
              ),
              child: Icon(
                Icons.sports_esports_rounded,
                size: 18,
                color: fonoTheme.highlight,
              ),
            ),
            const SizedBox(width: 10),
            const Text('FonoGames'),
          ],
        ),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(
            height: 1,
            color: fonoTheme.topbarBorder,
          ),
        ),
      ),
      body: SafeArea(
        child: IndexedStack(
          index: _selectedIndex,
          children: [
            GamesTab(user: user),
            const ProgressTab(),
            ProfileTab(user: user),
          ],
        ),
      ),
      bottomNavigationBar: DecoratedBox(
        decoration: BoxDecoration(
          border: Border(
            top: BorderSide(color: colorScheme.outline),
          ),
        ),
        child: NavigationBar(
          selectedIndex: _selectedIndex,
          onDestinationSelected: (index) {
            setState(() => _selectedIndex = index);
          },
          destinations: const [
            NavigationDestination(
              icon: Icon(Icons.sports_esports_outlined),
              selectedIcon: Icon(Icons.sports_esports_rounded),
              label: 'Jogos',
            ),
            NavigationDestination(
              icon: Icon(Icons.insights_outlined),
              selectedIcon: Icon(Icons.insights_rounded),
              label: 'Progresso',
            ),
            NavigationDestination(
              icon: Icon(Icons.person_outline_rounded),
              selectedIcon: Icon(Icons.person_rounded),
              label: 'Perfil',
            ),
          ],
        ),
      ),
    );
  }
}
