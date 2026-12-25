import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api/api_providers.dart';
import '../../../core/api/generated/api.dart';

class PatientsRepository {
  PatientsRepository(this._client);

  final PatientsClient _client;

  Future<List<PatientsListResponseDtoItemsItem>> listPatients() async {
    final response = await _client.listPatients();
    return response.items;
  }

  Future<CreatePatientResponseDto> createPatient(
    CreatePatientRequestDto body,
  ) {
    return _client.createPatient(body: body);
  }

  Future<PatientInviteActionResponseDto> confirmInvite(
    String patientId, {
    String? email,
  }) {
    return _client.confirmPatientInvite(
      patientId: patientId,
      body: ConfirmPatientInviteRequestDto(email: email),
    );
  }

  Future<PatientInviteActionResponseDto> resendInvite(String patientId) {
    return _client.resendPatientInvite(patientId: patientId);
  }
}

final patientsRepositoryProvider = Provider<PatientsRepository>((ref) {
  return PatientsRepository(ref.watch(patientsClientProvider));
});

final patientsListProvider =
    FutureProvider.autoDispose<List<PatientsListResponseDtoItemsItem>>(
        (ref) async {
  return ref.watch(patientsRepositoryProvider).listPatients();
});
