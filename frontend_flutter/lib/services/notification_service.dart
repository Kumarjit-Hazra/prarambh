/// Notification Service
///
/// Handles Firebase Cloud Messaging (FCM) initialization,
/// token management, and notification display.
///
/// Falls back to a no-op when Firebase is not configured
/// (e.g., during development without Firebase setup).

import 'package:flutter/foundation.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import '../firebase_options.dart';

class NotificationService {
  static String? _fcmToken;

  /// Get the current FCM token
  static String? get fcmToken => _fcmToken;

  /// Initialize FCM and request notification permissions.
  ///
  /// This is a placeholder that logs to console.
  /// To enable real FCM:
  /// 1. Add google-services.json (Android) or GoogleService-Info.plist (iOS)
  /// 2. Uncomment the Firebase initialization in main.dart
  /// 3. Uncomment the Firebase messaging code below
  static Future<void> initialize() async {
    try {
      await Firebase.initializeApp(
        options: DefaultFirebaseOptions.currentPlatform,
      );

      final messaging = FirebaseMessaging.instance;

      // Request permission (iOS)
      final settings = await messaging.requestPermission(
        alert: true,
        badge: true,
        sound: true,
      );

      if (settings.authorizationStatus == AuthorizationStatus.authorized) {
        _fcmToken = await messaging.getToken();
        debugPrint('[FCM] Token: $_fcmToken');

        // Listen for token refresh
        messaging.onTokenRefresh.listen((newToken) {
          _fcmToken = newToken;
          debugPrint('[FCM] Token refreshed: $newToken');
        });

        // Handle foreground notifications
        FirebaseMessaging.onMessage.listen((RemoteMessage message) {
          debugPrint('[FCM] Foreground message: ${message.notification?.title}');
          _showLocalNotification(message);
        });

        // Handle notification tap (app in background)
        FirebaseMessaging.onMessageOpenedApp.listen((RemoteMessage message) {
          debugPrint('[FCM] Background tap: ${message.data}');
          _handleNotificationTap(message);
        });
      }

      debugPrint('[Notification] Service initialized (demo mode)');
      _fcmToken = 'demo-token-${DateTime.now().millisecondsSinceEpoch}';
    } catch (e) {
      debugPrint('[Notification] Initialization error: $e');
    }
  }

  /// Display a local notification for a foreground FCM message
  // ignore: unused_element
  static void _showLocalNotification(dynamic message) {
    // Implementation would use flutter_local_notifications package
    debugPrint('[Notification] Would show local notification');
  }

  /// Handle when user taps on a notification
  // ignore: unused_element
  static void _handleNotificationTap(dynamic message) {
    // Navigate to the relevant opportunity detail screen
    debugPrint('[Notification] Would navigate to opportunity detail');
  }
}
