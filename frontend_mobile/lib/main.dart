import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'providers/providers.dart';
import 'providers/update_provider.dart';
import 'widgets/update_dialog.dart';
import 'routes/app_router.dart';
import 'theme/app_theme.dart';

final FlutterLocalNotificationsPlugin flutterLocalNotificationsPlugin =
    FlutterLocalNotificationsPlugin();

// Riverpod provider for the OTA update notifier (works inside ProviderScope).
final updateNotifierProvider =
    ChangeNotifierProvider<UpdateNotifier>((ref) => UpdateNotifier());

@pragma('vm:entry-point')
Future<void> _firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  await Firebase.initializeApp();
}

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // Set preferred orientations
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);

  try {
    await Firebase.initializeApp();
    final firebaseApp = Firebase.app();
    debugPrint(
      'Firebase initialized: name=${firebaseApp.name} '
      'projectId=${firebaseApp.options.projectId} '
      'appId=${firebaseApp.options.appId}',
    );
    FirebaseMessaging.onBackgroundMessage(_firebaseMessagingBackgroundHandler);
    const androidSettings = AndroidInitializationSettings('@mipmap/ic_launcher');
    const iosSettings = DarwinInitializationSettings();
    await flutterLocalNotificationsPlugin.initialize(
      const InitializationSettings(android: androidSettings, iOS: iosSettings),
    );
  } on FirebaseException catch (error, stackTrace) {
    debugPrint(
      'Firebase initialization failed: code=${error.code} '
      'message=${error.message}\n$stackTrace',
    );
  } catch (error, stackTrace) {
    debugPrint('Firebase initialization failed: $error\n$stackTrace');
  }

  runApp(
    const ProviderScope(
      child: JobCareVoiceApp(),
    ),
  );
}

class JobCareVoiceApp extends StatelessWidget {
  const JobCareVoiceApp({super.key});

  @override
  Widget build(BuildContext context) {
    return ScreenUtilInit(
      designSize: const Size(390, 844),
      minTextAdapt: true,
      splitScreenMode: true,
      ensureScreenSize: true,
      child: const _AppLauncher(),
    );
  }
}

class _AppLauncher extends ConsumerStatefulWidget {
  const _AppLauncher();

  @override
  ConsumerState<_AppLauncher> createState() => _AppLauncherState();
}

class _AppLauncherState extends ConsumerState<_AppLauncher>
    with WidgetsBindingObserver {
  bool _checking = false;
  bool _dialogShown = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    WidgetsBinding.instance.addPostFrameCallback((_) => _checkUpdate());
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // A cold start can fail while the network is still coming up. Retry when
    // the user returns to the app instead of giving up for the whole session.
    if (state == AppLifecycleState.resumed) _checkUpdate();
  }

  Future<void> _checkUpdate() async {
    if (_checking || _dialogShown || !mounted) return;
    _checking = true;
    final notifier = ref.read(updateNotifierProvider);
    await notifier.checkForUpdate();
    _checking = false;
    if (!mounted) return;
    final info = notifier.state.info;
    if (info == null || !info.isUpdateAvailable) return;
    _dialogShown = true;
    await showDialog(
      context: context,
      barrierDismissible: !info.forceUpdate,
      builder: (_) => UpdateDialog(info: info, force: info.forceUpdate),
    );
  }

  @override
  Widget build(BuildContext context) {
    final router = ref.watch(routerProvider);
    final lang = ref.watch(languageProvider);

    return MaterialApp.router(
      title: 'JobCare',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(lang),
      darkTheme: AppTheme.dark(lang),
      // The app's screens use light surfaces throughout. Following the
      // device's dark mode made typed text render white-on-white and
      // invisible, so the light theme is always used.
      themeMode: ThemeMode.light,
      routerConfig: router,
    );
  }
}
