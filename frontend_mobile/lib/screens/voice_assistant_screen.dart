import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:audioplayers/audioplayers.dart';
import '../providers/providers.dart';
import '../theme/app_colors.dart';
import '../theme/app_dimens.dart';
import '../widgets/voice_ring.dart';
import '../widgets/job_card.dart';
import '../models/voice_search_result.dart';
import '../routes/route_names.dart';
import '../core/localization.dart';

/// Voice assistant: speak a job requirement in your own language and get
/// real, filtered results back. The parsed filters are shown as chips so
/// the user can verify what the app understood, then tap a job to apply.
class VoiceAssistantScreen extends ConsumerStatefulWidget {
  const VoiceAssistantScreen({super.key});

  @override
  ConsumerState<VoiceAssistantScreen> createState() => _VoiceAssistantScreenState();
}

class _VoiceAssistantScreenState extends ConsumerState<VoiceAssistantScreen> {
  final AudioPlayer _audioPlayer = AudioPlayer();
  bool _showResults = false;
  String _speakingLanguage = 'en';

  static const List<Map<String, String>> _voiceLanguages = [
    {'code': 'en', 'name': 'English'},
    {'code': 'hi', 'name': 'हिंदी'},
    {'code': 'kn', 'name': 'ಕನ್ನಡ'},
    {'code': 'ta', 'name': 'தமிழ்'},
    {'code': 'te', 'name': 'తెలుగు'},
    {'code': 'mr', 'name': 'मराठी'},
    {'code': 'bn', 'name': 'বাংলা'},
  ];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final appLang = ref.read(languageProvider);
      if (_voiceLanguages.any((l) => l['code'] == appLang)) {
        setState(() => _speakingLanguage = appLang);
      }
      _startAssistant();
    });

    _audioPlayer.onPlayerStateChanged.listen((_) {});
  }

  @override
  void dispose() {
    _audioPlayer.dispose();
    super.dispose();
  }

  Future<void> _startAssistant() async {
    setState(() => _showResults = false);
    await ref.read(voiceProvider.notifier).startRecording();
  }

  void _handleStop() async {
    final notifier = ref.read(voiceProvider.notifier);
    final path = await notifier.stopRecording();
    if (path == null) return;

    await notifier.processSpeech(audioFilePath: path, language: _speakingLanguage);
    final state = ref.read(voiceProvider);

    if (mounted && state.audioUrl != null) {
      await _audioPlayer.play(UrlSource(state.audioUrl!));
    }

    final transcript = state.transcript ?? state.responseText ?? '';
    if (transcript.isEmpty) return;

    if (state.lastCommand != null) {
      final action = state.lastCommand!.action;
      final params = state.lastCommand!.parsedData;
      if (action == 'navigate') {
        final target = params?['target']?.toString().toLowerCase();
        if (target == 'profile') {
          if (mounted) context.push(RouteNames.profile);
          return;
        } else if (target == 'jobs') {
          if (mounted) context.push(RouteNames.jobs);
          return;
        }
      }
    }

    // Voice-first job search with real backend filters.
    final result = await notifier.searchJobsByVoice(
      transcript,
      language: _speakingLanguage,
    );
    if (mounted && result != null) {
      setState(() => _showResults = true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final voiceState = ref.watch(voiceProvider);
    final lang = ref.watch(languageProvider);
    final result = voiceState.lastSearchResult;

    return Scaffold(
      backgroundColor: AppColors.primary,
      body: SafeArea(
        child: Column(
          children: [
            const SizedBox(height: 12),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                IconButton(
                  icon: const Icon(Icons.close_rounded, color: Colors.white, size: 30),
                  onPressed: () => context.pop(),
                ),
                Text(
                  AppStrings.get('voice_assistant', lang),
                  style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 1.2),
                ),
                IconButton(
                  icon: const Icon(Icons.help_outline_rounded,
                      color: Colors.white70, size: 28),
                  onPressed: () => context.push(RouteNames.voiceHelp),
                ),
              ],
            ),
            const Spacer(),
            GestureDetector(
              onTap: voiceState.isListening ? _handleStop : _startAssistant,
              child: VoiceRing(
                size: 160,
                state: voiceState.isProcessing
                    ? VoiceRingState.processing
                    : (voiceState.isListening
                        ? VoiceRingState.listening
                        : VoiceRingState.idle),
              ),
            ),
            const SizedBox(height: 28),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 40),
              child: Text(
                voiceState.isProcessing
                    ? AppStrings.get('processing', lang)
                    : (voiceState.transcript ??
                        AppStrings.get('speak_now', lang)),
                textAlign: TextAlign.center,
                style: const TextStyle(
                    color: Colors.white,
                    fontSize: 21,
                    fontWeight: FontWeight.w700),
              ),
            ),
            const Spacer(),
            SizedBox(
              height: 40,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 20),
                itemCount: _voiceLanguages.length,
                itemBuilder: (context, index) {
                  final vLang = _voiceLanguages[index];
                  final isSelected = _speakingLanguage == vLang['code'];
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      label: Text(vLang['name']!),
                      selected: isSelected,
                      onSelected: (val) {
                        if (val) setState(() => _speakingLanguage = vLang['code']!);
                      },
                      backgroundColor: Colors.white.withOpacity(0.1),
                      selectedColor: AppColors.gold500,
                      labelStyle: TextStyle(
                        color: isSelected ? AppColors.navy900 : Colors.white,
                        fontWeight: FontWeight.w700,
                        fontSize: 12.5,
                      ),
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(20)),
                      showCheckmark: false,
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 24),
          ],
        ),
      ),
      bottomSheet: _showResults && result != null
          ? _VoiceResultsSheet(
              result: result,
              onRetry: _startAssistant,
              onClose: () => setState(() => _showResults = false),
            )
          : null,
    );
  }
}

class _VoiceResultsSheet extends ConsumerWidget {
  final VoiceSearchResult result;
  final VoidCallback onRetry;
  final VoidCallback onClose;

  const _VoiceResultsSheet({
    required this.result,
    required this.onRetry,
    required this.onClose,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final lang = ref.watch(languageProvider);
    final chips = result.displayChips();

    return Container(
      height: MediaQuery.of(context).size.height * 0.62,
      decoration: const BoxDecoration(
        color: AppColors.backgroundLight,
        borderRadius: BorderRadius.vertical(top: Radius.circular(AppDimens.radiusXl)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SizedBox(height: 10),
          Center(
            child: Container(
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: AppColors.grey200,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 4),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '"${result.query}"',
                        style: const TextStyle(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w700,
                          color: AppColors.textPrimary,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${result.resultsCount} ${AppStrings.get('jobs_tab', lang)}',
                        style: const TextStyle(
                          fontSize: 12,
                          color: AppColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                TextButton(
                  onPressed: onClose,
                  style: TextButton.styleFrom(
                    foregroundColor: AppColors.primary,
                  ),
                  child: Text(AppStrings.get('retry', lang)),
                ),
              ],
            ),
          ),
          // Parsed filter chips — proof the voice understood the request.
          if (chips.isNotEmpty)
            SizedBox(
              height: 40,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                children: [
                  for (final chip in chips)
                    Container(
                      margin: const EdgeInsets.only(right: 8),
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 7),
                      decoration: BoxDecoration(
                        color: AppColors.gold50,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: AppColors.gold200),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.tune_rounded,
                              size: 13, color: AppColors.goldInk),
                          const SizedBox(width: 5),
                          Text(
                            chip.$1 == 'location'
                                ? chip.$2
                                : chip.$2,
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: AppColors.goldInk,
                            ),
                          ),
                        ],
                      ),
                    ),
                ],
              ),
            ),
          Expanded(
            child: result.jobs.isEmpty
                ? Center(
                    child: Text(
                      AppStrings.get('no_jobs_found', lang),
                      style: const TextStyle(
                        color: AppColors.textSecondary,
                        fontSize: 14,
                      ),
                    ),
                  )
                : ListView.separated(
                    padding: const EdgeInsets.fromLTRB(16, 10, 16, 16),
                    itemCount: result.jobs.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 12),
                    itemBuilder: (context, index) => JobCard(
                      job: result.jobs[index],
                      isFullWidth: true,
                      onTap: () => context
                          .push('${RouteNames.jobDetail}/${result.jobs[index].id}'),
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}
