import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:path_provider/path_provider.dart';
import 'package:open_file/open_file.dart';

import '../core/constants.dart';

/// Result of checking for an available app update.
///
/// Parsed from the backend `/system/version/` response, which itself is
/// generated from the production release manifest — never from hardcoded data.
class AppUpdateInfo {
  final String version;
  final int versionCode;
  final int minimumVersionCode;
  final String downloadUrl;
  final String? sha256;
  final String? downloadPageUrl;
  final double fileSizeMb;
  final bool forceUpdate;
  final List<String> releaseNotes;
  final int currentVersionCode;
  final String currentVersion;

  const AppUpdateInfo({
    required this.version,
    required this.versionCode,
    required this.minimumVersionCode,
    required this.downloadUrl,
    this.sha256,
    this.downloadPageUrl,
    required this.fileSizeMb,
    required this.forceUpdate,
    required this.releaseNotes,
    required this.currentVersionCode,
    required this.currentVersion,
  });

  /// Downgrade protection: a lower (or equal) build is never an update.
  bool get isUpdateAvailable => versionCode > currentVersionCode;

  /// The backend marks mandatory updates from the manifest's minimum build.
  bool get isMandatory => forceUpdate || (isUpdateAvailable && currentVersionCode < minimumVersionCode);

  static AppUpdateInfo fromPayload(
    Map payload, {
    required int currentCode,
    required String currentVersion,
  }) {
    final notes = (payload['release_notes'] as List?)
        ?.map((e) => e.toString())
        .toList(growable: false);
    final rawSha = payload['sha256']?.toString().trim();
    final rawPage = payload['download_page_url']?.toString().trim();

    return AppUpdateInfo(
      version: payload['version']?.toString() ?? '',
      versionCode: (payload['version_code'] as num?)?.toInt() ?? 0,
      minimumVersionCode: (payload['minimum_supported_version_code'] as num?)?.toInt() ?? 1,
      downloadUrl: payload['download_url']?.toString() ?? '',
      sha256: (rawSha != null && rawSha.length == 64) ? rawSha.toLowerCase() : null,
      downloadPageUrl: (rawPage != null && rawPage.isNotEmpty) ? rawPage : null,
      fileSizeMb: (payload['file_size_mb'] as num?)?.toDouble() ?? 26.0,
      forceUpdate: payload['force_update'] as bool? ?? false,
      releaseNotes: notes ?? const <String>[],
      currentVersionCode: currentCode,
      currentVersion: currentVersion,
    );
  }
}

/// Downloads the APK with progress callbacks, verifies its SHA-256, and opens
/// the installer. Android remains in control of the actual installation.
class AppUpdateService {
  final Dio _dio = Dio(BaseOptions(
    connectTimeout: const Duration(seconds: 30),
    receiveTimeout: const Duration(minutes: 5),
  ));

  // Kept as an independent fallback: builds compiled before the API URL was
  // moved to Cloudflare could otherwise never discover a new release.
  static const String _fallbackVersionUrl =
      'https://api.jobcare.co.in/api/v1/system/version/';

  Future<AppUpdateInfo?> _fetchVersion(
    String url,
    PackageInfo info,
    int currentCode,
  ) async {
    final response = await _dio.get(
      url,
      queryParameters: {
        'platform': 'android',
        'current_version_code': currentCode,
      },
      options: Options(headers: {'Accept': 'application/json'}),
    );
    final data = response.data;
    final payload = (data is Map && data['data'] is Map) ? data['data'] as Map : data;
    if (payload is! Map || (data is Map && data['success'] == false)) return null;
    return AppUpdateInfo.fromPayload(
      payload,
      currentCode: currentCode,
      currentVersion: info.version,
    );
  }

  Future<AppUpdateInfo?> checkForUpdate() async {
    try {
      final info = await PackageInfo.fromPlatform();
      final currentCode = int.tryParse(info.buildNumber) ?? 1;
      final urls = <String>[
        '${AppConstants.baseUrl}system/version/',
        _fallbackVersionUrl,
      ];
      for (final url in urls) {
        try {
          final result = await _fetchVersion(url, info, currentCode);
          if (result != null) return result;
          debugPrint('Update check returned no data from $url');
        } catch (e) {
          debugPrint('Update check failed for $url: $e');
        }
      }
      return null;
    } catch (e) {
      debugPrint('Update check failed: $e');
      return null;
    }
  }

  /// Download APK to a temp dir and return its path after verifying its hash.
  Future<String> downloadApk(
    String url, {
    void Function(int received, int total)? onProgress,
    String? expectedSha256,
  }) async {
    if (!url.toLowerCase().startsWith('https://')) {
      throw const FormatException('Update APK must be downloaded over HTTPS');
    }

    final dir = await getExternalStorageDirectory() ?? await getTemporaryDirectory();
    final filePath = '${dir.path}/jobcare-update.apk';

    // remove any previous partial download
    final existing = File(filePath);
    if (await existing.exists()) await existing.delete();

    await _dio.download(
      url,
      filePath,
      onReceiveProgress: onProgress,
      options: Options(
        receiveTimeout: const Duration(minutes: 10),
        headers: {'Accept': 'application/octet-stream'},
      ),
    );

    if (expectedSha256 != null) {
      final digest = await sha256.bind(File(filePath).openRead()).first;
      if (digest.toString().toLowerCase() != expectedSha256.toLowerCase()) {
        if (await existing.exists()) await existing.delete();
        throw const FormatException('Downloaded APK failed integrity verification');
      }
    }

    return filePath;
  }

  Future<void> installApk(String filePath) async {
    final result = await OpenFile.open(filePath);
    debugPrint('Install result: ${result.type} - ${result.message}');
  }
}
