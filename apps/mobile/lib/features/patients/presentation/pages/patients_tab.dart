import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/api/generated/api.dart';
import '../../application/clinical_context_controller.dart';
import '../../data/patients_repository.dart';

enum _PatientFilter { all, pendingConfirmation, invitePending }

class PatientsTab extends ConsumerStatefulWidget {
  const PatientsTab({
    super.key,
    required this.onAttendPatient,
  });

  final VoidCallback onAttendPatient;

  @override
  ConsumerState<PatientsTab> createState() => _PatientsTabState();
}

class _PatientsTabState extends ConsumerState<PatientsTab> {
  String _search = '';
  _PatientFilter _filter = _PatientFilter.all;

  Future<void> _openConfirmInviteSheet(
    PatientsListResponseDtoItemsItem patient,
  ) async {
    final emailController = TextEditingController(text: patient.email);
    final confirmedEmail = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => Padding(
        padding: EdgeInsets.fromLTRB(
          20,
          20,
          20,
          MediaQuery.of(ctx).viewInsets.bottom + 24,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Confirmar convite de ${patient.name}',
              style: Theme.of(ctx).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            const Text(
              'Confira (ou corrija) o e-mail do responsável antes de enviar o link de ativação.',
            ),
            const SizedBox(height: 12),
            TextField(
              controller: emailController,
              keyboardType: TextInputType.emailAddress,
              decoration: const InputDecoration(
                labelText: 'E-mail do responsável',
              ),
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () => Navigator.of(ctx).pop(emailController.text.trim()),
              child: const Text('Confirmar e enviar convite'),
            ),
          ],
        ),
      ),
    );
    emailController.dispose();

    if (confirmedEmail == null || confirmedEmail.isEmpty) return;

    try {
      final result = await ref
          .read(patientsRepositoryProvider)
          .confirmInvite(patient.id, email: confirmedEmail);
      ref.invalidate(patientsListProvider);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            result.inviteSent
                ? 'Convite enviado para $confirmedEmail!'
                : 'Paciente confirmado, mas houve falha no envio do e-mail.',
          ),
        ),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Não foi possível confirmar o convite. Tente novamente.'),
        ),
      );
    }
  }

  Future<void> _resendInvite(PatientsListResponseDtoItemsItem patient) async {
    try {
      final result =
          await ref.read(patientsRepositoryProvider).resendInvite(patient.id);
      ref.invalidate(patientsListProvider);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            result.inviteSent
                ? 'Novo convite enviado para ${patient.email}.'
                : 'Falha ao reenviar convite.',
          ),
        ),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Não foi possível reenviar o convite.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final patientsAsync = ref.watch(patientsListProvider);
    final selectedId = ref.watch(clinicalContextProvider).selectedPatient?.id;

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(
            children: [
              TextField(
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.search_rounded),
                  hintText: 'Buscar paciente por nome...',
                ),
                onChanged: (value) => setState(() => _search = value.trim().toLowerCase()),
              ),
              const SizedBox(height: 8),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: [
                    FilterChip(
                      label: const Text('Todos'),
                      selected: _filter == _PatientFilter.all,
                      onSelected: (_) =>
                          setState(() => _filter = _PatientFilter.all),
                    ),
                    const SizedBox(width: 8),
                    FilterChip(
                      label: const Text('Aguardando confirmação (IA)'),
                      selected: _filter == _PatientFilter.pendingConfirmation,
                      onSelected: (_) => setState(
                        () => _filter = _PatientFilter.pendingConfirmation,
                      ),
                    ),
                    const SizedBox(width: 8),
                    FilterChip(
                      label: const Text('Convite pendente'),
                      selected: _filter == _PatientFilter.invitePending,
                      onSelected: (_) =>
                          setState(() => _filter = _PatientFilter.invitePending),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: patientsAsync.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (_, _) => Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text('Erro ao carregar sua carteira de pacientes.'),
                  const SizedBox(height: 12),
                  ElevatedButton(
                    onPressed: () => ref.invalidate(patientsListProvider),
                    child: const Text('Tentar novamente'),
                  ),
                ],
              ),
            ),
            data: (patients) {
              final filtered = patients.where((p) {
                if (_search.isNotEmpty &&
                    !p.name.toLowerCase().contains(_search)) {
                  return false;
                }
                if (_filter == _PatientFilter.pendingConfirmation) {
                  return p.activationStatus ==
                      PatientsListResponseDtoItemsItemActivationStatus
                          .pendingConfirmation;
                }
                if (_filter == _PatientFilter.invitePending) {
                  return p.activationStatus ==
                      PatientsListResponseDtoItemsItemActivationStatus
                          .invitePending;
                }
                return true;
              }).toList();

              if (filtered.isEmpty) {
                return const Center(
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: Text(
                      'Nenhum paciente encontrado com este filtro.',
                      textAlign: TextAlign.center,
                    ),
                  ),
                );
              }

              return RefreshIndicator(
                onRefresh: () => ref.refresh(patientsListProvider.future),
                child: ListView.separated(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                  itemCount: filtered.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 10),
                  itemBuilder: (context, index) {
                    final patient = filtered[index];
                    final isSelected = patient.id == selectedId;
                    final isPendingConfirm = patient.activationStatus ==
                        PatientsListResponseDtoItemsItemActivationStatus
                            .pendingConfirmation;
                    final isInvitePending = patient.activationStatus ==
                        PatientsListResponseDtoItemsItemActivationStatus
                            .invitePending;

                    return Semantics(
                      label: 'Paciente ${patient.name}',
                      child: Card(
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      patient.name,
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleMedium
                                          ?.copyWith(fontWeight: FontWeight.w700),
                                    ),
                                  ),
                                  if (isSelected)
                                    const Chip(label: Text('Atendendo')),
                                ],
                              ),
                              const SizedBox(height: 2),
                              Text(
                                '${patient.ageGroup} · ${patient.releasedGames.length} jogo(s) liberado(s)',
                                style: Theme.of(context).textTheme.bodySmall,
                              ),
                              if (isPendingConfirm) ...[
                                const SizedBox(height: 8),
                                Wrap(
                                  spacing: 8,
                                  runSpacing: 8,
                                  children: [
                                    const Chip(
                                      label: Text('Aguardando confirmação (IA)'),
                                    ),
                                    ElevatedButton.icon(
                                      onPressed: () =>
                                          _openConfirmInviteSheet(patient),
                                      icon: const Icon(Icons.mark_email_read_outlined),
                                      label: const Text('Confirmar e enviar convite'),
                                    ),
                                  ],
                                ),
                              ] else if (isInvitePending) ...[
                                const SizedBox(height: 8),
                                Wrap(
                                  spacing: 8,
                                  children: [
                                    const Chip(label: Text('Convite enviado')),
                                    OutlinedButton.icon(
                                      onPressed: () => _resendInvite(patient),
                                      icon: const Icon(Icons.refresh_rounded),
                                      label: const Text('Reenviar convite'),
                                    ),
                                  ],
                                ),
                              ],
                              const SizedBox(height: 10),
                              Align(
                                alignment: Alignment.centerRight,
                                child: FilledButton.tonalIcon(
                                  onPressed: () {
                                    final ok = ref
                                        .read(clinicalContextProvider.notifier)
                                        .selectPatient(patient);
                                    if (ok) {
                                      widget.onAttendPatient();
                                    }
                                  },
                                  icon: const Icon(Icons.play_arrow_rounded),
                                  label: Text(
                                    isSelected
                                        ? 'Ir para jogos'
                                        : 'Atender paciente',
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}
