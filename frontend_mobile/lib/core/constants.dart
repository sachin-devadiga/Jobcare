class AppConstants {
  AppConstants._();

  static const String appName = 'JobCare';
  
  // Supplied at build time with --dart-define=API_BASE_URL=... when testing a
  // local backend (emulator: http://10.0.2.2:8000/api/v1/).
  // Never put provider credentials in a mobile application.
  // The default is the production API exposed through Cloudflare.
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://api.jobcare.co.in/api/v1/',
  );
  
  // Reduced timeouts to prevent the "Stuck" feeling
  static const Duration apiTimeout = Duration(seconds: 30);
  static const Duration authTimeout = Duration(seconds: 30); 

  static const String storageKeyToken = 'auth_token';
  static const String storageKeyRefreshToken = 'refresh_token';
  static const String storageKeyUser = 'user_data';
  static const String storageKeyLanguage = 'language';
  static const String storageKeyOnboardingSeen = 'onboarding_seen';

  // OTP delivery channel. Login OTPs are delivered over SMS by DiOTP;
  // the backend handles generation and verification through /auth/phone/*.
  static const String otpChannel = 'sms';

  // Endpoints for the active OTP channel.
  static String get otpRequestEndpoint =>
      otpChannel == 'sms' ? 'auth/phone/send-otp/' : 'auth/otp/email/request/';

  static String get otpVerifyEndpoint =>
      otpChannel == 'sms' ? 'auth/phone/verify/' : 'auth/otp/email/verify/';

}
