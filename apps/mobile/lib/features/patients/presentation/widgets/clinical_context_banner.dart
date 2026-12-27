import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../application/clinical_context_controller.dart';

/// Banner fixo no topo do shell profissional indicando o contexto ativo (FR-006/007/009).
class ClinicalContextBanner extends ConsumerWidget {
  const ClinicalContextBanner({
    super.key,
    required this.onSelectPatientTap,
  });

  final VoidCallback onSelectPatientTap;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final clinical = ref.watch(clinicalContextProvider);
    final controller = ref.read(clinicalContextProvider.notifier);
    final colorScheme = Theme.of(context).colorScheme;
    final patient = clinical.selectedPatient;

    final isAttending = patient != null;
    final bgColor = isAttending
        ? colorScheme.primaryContainer
        : colorScheme.surfaceContainerHighest;
    final fgColor = isAttending
        ? colorScheme.onPrimaryContainer
        : colorScheme.onSurfaceVariant;

    return Material(
      color: bgColor,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
        child: Row(
          children: [
            Icon(
              isAttending
                  ? (clinical.isSessionLocked
                      ? Icons.lock_rounded
                      : Icons.person_pin_rounded)
                  : Icons.science_outlined,
              size: 20,
              color: fgColor,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    isAttending
                        ? 'Atendendo: ${patient.name}'
                        : 'Modo Teste Livre',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.labelLarge?.copyWith(
                          color: fgColor,
                          fontWeight: FontWeight.w700,
                        ),
                  ),
                  Text(
                    isAttending
                        ? (clinical.isSessionLocked
                            ? 'Tela travada para o paciente'
                            : 'Jogos gravam no prontuário deste paciente')
                        : 'Partidas não afetam prontuários',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: fgColor.withValues(alpha: 0.85),
                        ),
                  ),
                ],
              ),
            ),
            if (isAttending && !clinical.isGameInProgress) ...[
              Semantics(
                button: true,
                label: clinical.isSessionLocked
                    ? 'Desbloquear sessão do paciente'
                    : 'Travar tela na sessão do paciente',
                child: IconButton(
                  tooltip: clinical.isSessionLocked
                      ? 'Desbloquear sessão'
                      : 'Travar tela na sessão do paciente',
                  onPressed: () async {
                    if (clinical.isSessionLocked) {
                      await controller.unlockSessionWithDeviceAuth();
                    } else {
                      controller.lockSession();
                    }
                  },
                  icon: Icon(
                    clinical.isSessionLocked
                        ? Icons.lock_open_rounded
                        : Icons.lock_outline_rounded,
                    color: fgColor,
                  ),
                ),
              ),
              if (!clinical.isSessionLocked)
                TextButton(
                  onPressed: controller.clearPatient,
                  child: const Text('Sair'),
                ),
            ] else if (!isAttending && !clinical.isGameInProgress)
              TextButton(
                onPressed: onSelectPatientTap,
                child: const Text('Selecionar'),
              ),
          ],
        ),
      ),
    );
  }
}
