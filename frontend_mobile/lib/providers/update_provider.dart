import 'package:flutter/foundation.dart';
import '../services/update_service.dart';

class UpdateState {
  final AppUpdateInfo? info;
  final bool checking;
  final bool downloading;
  final int received;
  final int total;
  final String? error;

  const UpdateState({
    this.info,
    this.checking = false,
    this.downloading = false,
    this.received = 0,
    this.total = 0,
    this.error,
  });

  UpdateState copyWith({
    AppUpdateInfo? info,
    bool? checking,
    bool? downloading,
    int? received,
    int? total,
    String? error,
  }) {
    return UpdateState(
      info: info ?? this.info,
      checking: checking ?? this.checking,
      downloading: downloading ?? this.downloading,
      received: received ?? this.received,
      total: total ?? this.total,
      error: error,
    );
  }
}

class UpdateNotifier extends ChangeNotifier {
  final AppUpdateService _service = AppUpdateService();
  UpdateState _state = const UpdateState();

  UpdateState get state => _state;

  Future<void> checkForUpdate() async {
    _state = _state.copyWith(checking: true, error: null);
    notifyListeners();
    final info = await _service.checkForUpdate();
    _state = _state.copyWith(
      info: info,
      checking: false,
      error: info == null ? 'Could not check for updates' : null,
    );
    notifyListeners();
  }

  Future<String?> download({void Function(int, int)? onProgress}) async {
    if (_state.info == null) return null;
    _state = _state.copyWith(downloading: true, error: null);
    notifyListeners();
    try {
      final path = await _service.downloadApk(
        _state.info!.downloadUrl,
        expectedSha256: _state.info!.sha256,
        onProgress: (received, total) {
          _state = _state.copyWith(received: received, total: total);
          notifyListeners();
          onProgress?.call(received, total);
        },
      );
      _state = _state.copyWith(downloading: false);
      notifyListeners();
      return path;
    } catch (e) {
      _state = _state.copyWith(downloading: false, error: e.toString());
      notifyListeners();
      return null;
    }
  }

  Future<void> install(String path) => _service.installApk(path);
}
