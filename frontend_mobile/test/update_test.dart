import 'package:flutter_test/flutter_test.dart';
import 'package:jobcare_voice/services/update_service.dart';

AppUpdateInfo buildInfo({required int latest, required int current, bool force = false}) {
  return AppUpdateInfo(
    version: '1.0.0',
    versionCode: latest,
    minimumVersionCode: 1,
    downloadUrl: 'https://jobcare.co.in/downloads/jobcare-employee.apk',
    sha256: 'a' * 64,
    fileSizeMb: 24.84,
    forceUpdate: force,
    releaseNotes: const ['Bug fixes'],
    currentVersionCode: current,
    currentVersion: '1.0.0',
  );
}

void main() {
  group('AppUpdateInfo', () {
    test('newer build is an update', () {
      expect(buildInfo(latest: 2, current: 1).isUpdateAvailable, true);
    });

    test('same build is not an update (no reinstall)', () {
      expect(buildInfo(latest: 1, current: 1).isUpdateAvailable, false);
    });

    test('downgrade attempts are rejected', () {
      expect(buildInfo(latest: 1, current: 5).isUpdateAvailable, false);
    });

    test('mandatory flag forces an update', () {
      final info = buildInfo(latest: 5, current: 1, force: true);
      expect(info.isMandatory, true);
    });
  });

  group('fromPayload', () {
    test('parses real version payload fields', () {
      final info = AppUpdateInfo.fromPayload(
        {
          'version': '1.2.0',
          'version_code': 5,
          'minimum_supported_version_code': 3,
          'download_url': 'https://jobcare.co.in/downloads/jobcare-employee.apk',
          'sha256': 'B' * 64,
          'download_page_url': 'https://jobcare.co.in/download/',
          'file_size_mb': 24.84,
          'force_update': true,
          'release_notes': ['Faster search', 'SMS OTP login'],
        },
        currentCode: 2,
        currentVersion: '1.0.0',
      );
      expect(info.version, '1.2.0');
      expect(info.versionCode, 5);
      expect(info.minimumVersionCode, 3);
      expect(info.sha256, 'b' * 64);
      expect(info.isMandatory, true);
      expect(info.releaseNotes.length, 2);
    });

    test('rejects an invalid checksum silently', () {
      final info = AppUpdateInfo.fromPayload(
        {'version': '1.0.1', 'version_code': 2, 'sha256': 'bad'},
        currentCode: 1,
        currentVersion: '1.0.0',
      );
      expect(info.sha256, isNull);
    });
  });
}
