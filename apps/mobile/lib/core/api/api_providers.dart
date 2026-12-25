import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../security/secure_session_storage.dart';
import 'dio_client.dart';
import 'generated/api.dart';

final sessionStorageProvider = Provider<SessionStorage>((ref) {
  return SecureSessionStorage();
});

final dioProvider = Provider<Dio>((ref) {
  final storage = ref.watch(sessionStorageProvider);
  return createFonoDio(sessionStorage: storage);
});

final apiProvider = Provider<Api>((ref) {
  final dio = ref.watch(dioProvider);
  return Api(dio);
});

final authClientProvider = Provider<AuthClient>((ref) {
  return ref.watch(apiProvider).auth;
});

final gamesClientProvider = Provider<GamesClient>((ref) {
  return ref.watch(apiProvider).games;
});

final notificationsClientProvider = Provider<NotificationsClient>((ref) {
  return ref.watch(apiProvider).notifications;
});

final patientsClientProvider = Provider<PatientsClient>((ref) {
  return ref.watch(apiProvider).patients;
});

final aiConnectionsClientProvider = Provider<AiConnectionsClient>((ref) {
  return ref.watch(apiProvider).aiConnections;
});
