import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../auth/application/auth_controller.dart';
import '../../../auth/domain/auth_state.dart';
import '../../../auth/presentation/widgets/biometric_opt_in_dialog.dart';
import '../../../patients/application/clinical_context_controller.dart';
import '../../../patients/presentation/pages/patients_tab.dart';
import '../../../patients/presentation/widgets/clinical_context_banner.dart';
import '../tabs/games_tab.dart';
import '../tabs/profile_tab.dart';
import '../tabs/progress_tab.dart';

/// Shell principal do PROFISSIONAL com 4 abas (Pacientes, Jogos, Progresso, Perfil),
/// banner fixo de contexto clínico e trava opcional de sessão (FR-005..009).
class ProfessionalShellPage extends ConsumerStatefulWidget {
  const ProfessionalShellPage({super.key});

  @override
  ConsumerState<ProfessionalShellPage> createState() =>
      _ProfessionalShellPageState();
}

class _ProfessionalShellPageState extends ConsumerState<ProfessionalShellPage> {
  int _selectedIndex = 0;
  bool _biometricDialogOpen = false;

  Future<void> _promptBiometricOptIn() async {
    if (_biometricDialogOpen || !mounted) return;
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
        await ref.read(authControllerProvider.notifier).dismissBiometricPrompt();
      }
    } finally {
      _biometricDialogOpen = false;
    }
  }

  Future<void> _handleSelectTab(int targetIndex) async {
    final clinical = ref.read(clinicalContextProvider);
    // FR-009: quando travado na sessão do paciente, voltar para Pacientes (0) ou Perfil (3) exige desbloqueio
    if (clinical.isSessionLocked && (targetIndex == 0 || targetIndex == 3)) {
      final unlocked = await ref
          .read(clinicalContextProvider.notifier)
          .unlockSessionWithDeviceAuth();
      if (!unlocked || !mounted) {
        return;
      }
    }
    setState(() => _selectedIndex = targetIndex);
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
        if (mounted) _promptBiometricOptIn();
      });
    }

    final user = authState.session.user;

    return Scaffold(
      appBar: AppBar(
        title: const Text('FonoGames Clínico'),
      ),
      body: Column(
        children: [
          ClinicalContextBanner(
            onSelectPatientTap: () => _handleSelectTab(0),
          ),
          Expanded(
            child: IndexedStack(
              index: _selectedIndex,
              children: [
                PatientsTab(
                  onAttendPatient: () => setState(() => _selectedIndex = 1),
                ),
                GamesTab(user: user),
                const ProgressTab(),
                ProfileTab(user: user),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex,
        onDestinationSelected: _handleSelectTab,
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.people_outline_rounded),
            selectedIcon: Icon(Icons.people_rounded),
            label: 'Pacientes',
          ),
          NavigationDestination(
            icon: Icon(Icons.videogame_asset_outlined),
            selectedIcon: Icon(Icons.videogame_asset_rounded),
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
