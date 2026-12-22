import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../auth/application/auth_controller.dart';
import '../../../auth/domain/auth_state.dart';
import '../tabs/games_tab.dart';
import '../tabs/profile_tab.dart';
import '../tabs/progress_tab.dart';

/// Shell inicial do usuário autenticado (`US4` / `FR-010`) com abas Jogos, Progresso e Perfil.
class PatientShellPage extends ConsumerStatefulWidget {
  const PatientShellPage({super.key});

  @override
  ConsumerState<PatientShellPage> createState() => _PatientShellPageState();
}

class _PatientShellPageState extends ConsumerState<PatientShellPage> {
  int _selectedIndex = 0;

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authControllerProvider);
    if (authState is! AuthAuthenticated) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    final user = authState.session.user;

    return Scaffold(
      appBar: AppBar(
        title: const Text('FonoGames'),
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
      bottomNavigationBar: NavigationBar(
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
    );
  }
}
