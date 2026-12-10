import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../main.dart';
import '../services/update_service.dart';

/// Shows an in-app update popup with download progress and an Install button.
/// No need to re-download from the website — users update directly in the app.
class UpdateDialog extends ConsumerStatefulWidget {
  const UpdateDialog({super.key, required this.info, this.force = false});

  final AppUpdateInfo info;
  final bool force;

  @override
  ConsumerState<UpdateDialog> createState() => _UpdateDialogState();
}

class _UpdateDialogState extends ConsumerState<UpdateDialog> {
  String? _downloadedPath;
  String? _error;

  @override
  void initState() {
    super.initState();
    // Start downloading as soon as the update is detected. The user only has
    // to confirm Android's install prompt; they never need to visit the site.
    WidgetsBinding.instance.addPostFrameCallback((_) => _downloadAndInstall());
  }

  Future<void> _downloadAndInstall() async {
    final notifier = ref.read(updateNotifierProvider);
    if (notifier.state.downloading || notifier.state.info == null) return;
    final path = await notifier.download();
    if (path == null) {
      if (mounted) setState(() => _error = 'Download failed. Check your internet connection.');
      return;
    }
    if (mounted) setState(() => _downloadedPath = path);
    // Android always shows its own confirmation screen for APK installs.
    await notifier.install(path);
  }

  @override
  Widget build(BuildContext context) {
    final update = ref.watch(updateNotifierProvider);
    final state = update.state;
    final info = state.info ?? widget.info;
    final progress = state.total > 0 ? state.received / state.total : 0.0;

    return PopScope<Object?>(
      canPop: !widget.force && _downloadedPath == null,
      child: AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        titlePadding: const EdgeInsets.fromLTRB(24, 24, 24, 8),
        contentPadding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: const Color(0xFFE8F5F1),
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Icon(Icons.system_update_rounded, color: Color(0xFF1F8268)),
            ),
            const SizedBox(width: 12),
            const Expanded(
              child: Text('New version available', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 19)),
            ),
          ],
        ),
        content: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                'Version ${info.version} · ${info.fileSizeMb.toStringAsFixed(0)} MB',
                style: const TextStyle(color: Color(0xFF8C8594), fontSize: 13),
              ),
              const SizedBox(height: 12),
              const Text("What's new", style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
              const SizedBox(height: 6),
              ...info.releaseNotes.map(
                (note) => Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.check_circle, size: 16, color: Color(0xFF1F8268)),
                      const SizedBox(width: 8),
                      Expanded(child: Text(note, style: const TextStyle(fontSize: 13))),
                    ],
                  ),
                ),
              ),
              if (state.downloading) ...[
                const SizedBox(height: 18),
                LinearProgressIndicator(value: progress, minHeight: 6),
                const SizedBox(height: 6),
                Text(
                  'Downloading ${(progress * 100).toStringAsFixed(0)}% · ${(state.received / 1024 / 1024).toStringAsFixed(1)} MB',
                  style: const TextStyle(fontSize: 12, color: Color(0xFF8C8594)),
                ),
              ],
              if (_error != null || state.error != null)
                Padding(
                  padding: const EdgeInsets.only(top: 10),
                  child: Text(_error ?? state.error!, style: const TextStyle(color: Colors.red, fontSize: 12)),
                ),
            ],
          ),
        ),
        actions: [
          if (!widget.force && _downloadedPath == null && !state.downloading)
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text('Later'),
            ),
          if (_downloadedPath != null)
            ElevatedButton.icon(
              icon: const Icon(Icons.install_mobile),
              label: const Text('Install update'),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF1F8268),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              onPressed: () async {
                await ref.read(updateNotifierProvider).install(_downloadedPath!);
                if (mounted) Navigator.of(context).pop();
              },
            )
          else
            ElevatedButton.icon(
              icon: state.downloading
                  ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Icon(Icons.download_rounded),
              label: Text(state.downloading ? 'Downloading...' : 'Update now'),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF1F8268),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              onPressed: state.downloading
                  ? null
                  : () async {
                      final path = await ref.read(updateNotifierProvider).download();
                      if (path != null && mounted) {
                        setState(() => _downloadedPath = path);
                      } else {
                        setState(() => _error = 'Download failed. Check your internet connection.');
                      }
                    },
            ),
        ],
      ),
    );
  }
}
