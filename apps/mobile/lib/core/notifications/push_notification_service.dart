import 'dart:async';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../features/notifications/data/notifications_repository.dart';

const String kFonoWeeklyGoalChannelId = 'fono_weekly_goal';
const String kFonoWeeklyGoalChannelName = 'Metas Semanais';
const String kFonoWeeklyGoalChannelDescription =
    'Lembretes motivacionais da meta semanal de prática no FonoGames.';

@pragma('vm:entry-point')
Future<void> fonoFirebaseMessagingBackgroundHandler(RemoteMessage message) async {
  // O Android exibe automaticamente notificações com payload `notification` em background.
  if (Firebase.apps.isEmpty) {
    try {
      await Firebase.initializeApp();
    } catch (_) {
      // Sem configuração Firebase disponível neste ambiente.
    }
  }
}

class PushNotificationService {
  PushNotificationService(this._repository);

  final NotificationsRepository _repository;
  final FlutterLocalNotificationsPlugin _localNotifications =
      FlutterLocalNotificationsPlugin();

  bool _initialized = false;
  String? _registeredToken;
  VoidCallback? _onNotificationTap;
  StreamSubscription<RemoteMessage>? _onMessageSub;
  StreamSubscription<RemoteMessage>? _onMessageOpenedSub;
  StreamSubscription<String>? _onTokenRefreshSub;

  bool get _isAndroidRuntime =>
      !kIsWeb && defaultTargetPlatform == TargetPlatform.android;

  Future<void> initialize({required VoidCallback onNotificationTap}) async {
    _onNotificationTap = onNotificationTap;
    if (_initialized || !_isAndroidRuntime || Firebase.apps.isEmpty) {
      return;
    }

    try {
      const androidInit = AndroidInitializationSettings('@mipmap/ic_launcher');
      const initSettings = InitializationSettings(android: androidInit);
      await _localNotifications.initialize(
        initSettings,
        onDidReceiveNotificationResponse: (_) {
          _onNotificationTap?.call();
        },
      );

      final androidPlugin = _localNotifications
          .resolvePlatformSpecificImplementation<
              AndroidFlutterLocalNotificationsPlugin>();

      await androidPlugin?.createNotificationChannel(
        const AndroidNotificationChannel(
          kFonoWeeklyGoalChannelId,
          kFonoWeeklyGoalChannelName,
          description: kFonoWeeklyGoalChannelDescription,
          importance: Importance.high,
        ),
      );

      _onMessageSub = FirebaseMessaging.onMessage.listen((message) {
        unawaited(_showForegroundNotification(message));
      });

      _onMessageOpenedSub =
          FirebaseMessaging.onMessageOpenedApp.listen((_) {
        _onNotificationTap?.call();
      });

      final initialMessage = await FirebaseMessaging.instance.getInitialMessage();
      if (initialMessage != null) {
        _onNotificationTap?.call();
      }

      _initialized = true;
    } catch (_) {
      // Ignora falhas de inicialização em ambientes sem Play Services/FCM (ex.: testes).
    }
  }

  Future<void> syncDeviceRegistrationForAuthenticatedUser() async {
    if (!_isAndroidRuntime || Firebase.apps.isEmpty) {
      return;
    }

    try {
      final androidPlugin = _localNotifications
          .resolvePlatformSpecificImplementation<
              AndroidFlutterLocalNotificationsPlugin>();
      await androidPlugin?.requestNotificationsPermission();

      final messaging = FirebaseMessaging.instance;
      final settings = await messaging.requestPermission(
        alert: true,
        badge: true,
        sound: true,
      );

      final authorized =
          settings.authorizationStatus == AuthorizationStatus.authorized ||
              settings.authorizationStatus == AuthorizationStatus.provisional;
      if (!authorized) {
        return;
      }

      // Usa getToken/onTokenRefresh (token FCM padrão compatível com firebase-admin
      // sendEachForMulticast). Na v17 do firebase_messaging, register()/onRegistered
      // usa FID e falha no Android sem opt-in explícito no AndroidManifest.
      // ignore: deprecated_member_use
      final currentToken = await messaging.getToken();
      if (currentToken != null && currentToken.trim().length >= 20) {
        await _registerToken(currentToken.trim());
      }

      await _onTokenRefreshSub?.cancel();
      // ignore: deprecated_member_use
      _onTokenRefreshSub = messaging.onTokenRefresh.listen((newToken) {
        if (newToken.trim().length >= 20) {
          unawaited(_registerToken(newToken.trim()));
        }
      });
    } catch (error) {
      debugPrint('PushNotificationService sync error: $error');
      // Falhas de push não devem bloquear o fluxo de autenticação do paciente.
    }
  }

  Future<void> unregisterCurrentDevice() async {
    await _onTokenRefreshSub?.cancel();
    _onTokenRefreshSub = null;

    if (!_isAndroidRuntime || Firebase.apps.isEmpty) {
      _registeredToken = null;
      return;
    }

    try {
      final token = _registeredToken;
      if (token != null && token.trim().length >= 20) {
        await _repository.unregisterDevice(token: token.trim());
      }
    } catch (_) {
      // Não bloqueia logout em caso de erro de rede.
    } finally {
      _registeredToken = null;
    }
  }

  Future<void> _registerToken(String token) async {
    try {
      await _repository.registerAndroidDevice(
        token: token,
        deviceLabel: 'Android',
      );
      _registeredToken = token;
    } catch (_) {
      // Silencioso para não interromper uso dos jogos.
    }
  }

  Future<void> _showForegroundNotification(RemoteMessage message) async {
    final notification = message.notification;
    if (notification == null) {
      return;
    }

    const androidDetails = AndroidNotificationDetails(
      kFonoWeeklyGoalChannelId,
      kFonoWeeklyGoalChannelName,
      channelDescription: kFonoWeeklyGoalChannelDescription,
      importance: Importance.high,
      priority: Priority.high,
    );

    await _localNotifications.show(
      notification.hashCode,
      notification.title ?? 'FonoGames',
      notification.body ?? 'Hora de praticar sua meta semanal!',
      const NotificationDetails(android: androidDetails),
    );
  }

  void dispose() {
    unawaited(_onMessageSub?.cancel());
    unawaited(_onMessageOpenedSub?.cancel());
    unawaited(_onTokenRefreshSub?.cancel());
  }
}

final pushNotificationServiceProvider = Provider<PushNotificationService>((ref) {
  final service = PushNotificationService(
    ref.watch(notificationsRepositoryProvider),
  );
  ref.onDispose(service.dispose);
  return service;
});
