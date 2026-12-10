import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';
import '../providers/providers.dart';
import '../routes/route_names.dart';
import '../theme/app_colors.dart';
import '../widgets/shimmer_loading.dart';
import '../core/localization.dart';

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(profileProvider.notifier).fetchEmployeeProfile();
    });
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authProvider);
    final profileState = ref.watch(profileProvider);
    final profile = profileState.employeeProfile;
    final user = authState.user;
    final lang = ref.watch(languageProvider);

    return Scaffold(
      backgroundColor: AppColors.surface,
      appBar: AppBar(
        backgroundColor: AppColors.primary,
        title: Text(AppStrings.get('my_profile', lang), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
        actions: [
          IconButton(
            icon: const Icon(Icons.settings_outlined, color: Colors.white),
            onPressed: () => context.push(RouteNames.settings),
          ),
        ],
      ),
      body: profileState.isLoading && profile == null
          ? const _ProfileShimmer()
          : SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  _buildProfileHeader(user, profile, lang),
                  const SizedBox(height: 16),
                  _buildCompletionCard(profile?.completionScore ?? 0.0, lang),
                  const SizedBox(height: 16),
                  _buildActionCard(
                    icon: Icons.mic_rounded,
                    title: AppStrings.get('voice_resume', lang),
                    subtitle: AppStrings.get('voice_resume_pref', lang),
                    onTap: () => context.push(RouteNames.voiceResume),
                    isHighlight: true,
                    lang: lang,
                  ),
                  const SizedBox(height: 16),
                  if ((profile?.resumeUrl ?? '').isNotEmpty)
                    _buildActionCard(
                      icon: Icons.picture_as_pdf_rounded,
                      title: AppStrings.get('download_pdf', lang),
                      subtitle: AppStrings.get('resume_generated', lang),
                      onTap: () async {
                        final url = Uri.tryParse(profile?.resumeUrl ?? '');
                        if (url != null && await canLaunchUrl(url)) {
                          await launchUrl(url, mode: LaunchMode.externalApplication);
                        }
                      },
                      lang: lang,
                    ),
                  const SizedBox(height: 16),
                  _buildSectionCard(AppStrings.get('work_experience', lang), Icons.work_outline, _editExperiences),
                  _buildSectionCard(AppStrings.get('education', lang), Icons.school_outlined, _editEducation),
                  _buildSectionCard(AppStrings.get('skills', lang), Icons.star_outline, _editSkills),
                  _buildSectionCard(AppStrings.get('languages_known', lang), Icons.translate_rounded, _editLanguages),
                  _buildSectionCard(AppStrings.get('expected_salary', lang), Icons.currency_rupee_rounded, _editExpectedSalary),
                  _buildSectionCard(AppStrings.get('preferred_locations', lang), Icons.location_on_outlined, _editPreferredLocations),
                  _buildSectionCard(AppStrings.get('availability', lang), Icons.event_available_rounded, _editAvailability),
                  const SizedBox(height: 24),
                  _buildLogoutButton(lang),
                  const SizedBox(height: 100),
                ],
              ),
            ),
    );
  }

  Future<String?> _showNumberEditor({
    required String title,
    String? initialValue,
  }) async {
    final controller = TextEditingController(text: initialValue ?? '');
    return showDialog<String>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(title, style: const TextStyle(fontSize: 17)),
        content: TextField(
          controller: controller,
          keyboardType: TextInputType.number,
          decoration: const InputDecoration(prefixText: '₹ '),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () =>
                Navigator.pop(dialogContext, controller.text.trim()),
            child: const Text('Save'),
          ),
        ],
      ),
    );
  }

  Widget _buildProfileHeader(dynamic user, dynamic profile, String lang) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: Row(
        children: [
          CircleAvatar(
            radius: 35,
            backgroundColor: AppColors.primary.withOpacity(0.1),
            child: const Icon(Icons.person, size: 40, color: AppColors.primary),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(user?.name ?? 'User Name', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                const SizedBox(height: 4),
                Text(profile?.city ?? AppStrings.get('location_not_set', lang), style: TextStyle(color: Colors.grey.shade600)),
              ],
            ),
          ),
          IconButton(
            icon: const Icon(Icons.edit_outlined, color: AppColors.primary),
            onPressed: () => context.push(RouteNames.editProfile),
          ),
        ],
      ),
    );
  }

  Future<void> _editSkills() async {
    final profile = ref.read(profileProvider).employeeProfile;
    final value = await _showCollectionEditor(
      title: 'Skills',
      hint: 'One skill per line, e.g. Driving',
      initialValue: profile?.skills.join('\n') ?? '',
    );
    if (value == null) return;
    final skills = value
        .split('\n')
        .map((item) => item.trim())
        .where((item) => item.isNotEmpty)
        .toSet()
        .toList();
    await ref.read(profileProvider.notifier).updateEmployeeProfile(skills: skills);
  }

  Future<void> _editLanguages() async {
    final profile = ref.read(profileProvider).employeeProfile;
    final value = await _showCollectionEditor(
      title: AppStrings.get('languages_known', lang()),
      hint: 'One language per line, e.g. Hindi',
      initialValue:
          (profile?.languages ?? const []).map((l) => l.name).join('\n'),
    );
    if (value == null) return;
    final languages = value
        .split('\n')
        .map((item) => item.trim())
        .where((item) => item.isNotEmpty)
        .toSet()
        .toList();
    await ref
        .read(profileProvider.notifier)
        .updateEmployeeProfile(languages: languages);
  }

  String lang() => ref.read(languageProvider);

  Future<void> _editExpectedSalary() async {
    final profile = ref.read(profileProvider).employeeProfile;
    final current = profile?.expectedSalary;
    final value = await _showNumberEditor(
      title: AppStrings.get('expected_salary', lang()),
      initialValue: current,
    );
    if (value == null) return;
    await ref
        .read(profileProvider.notifier)
        .updateEmployeeProfile(expectedSalary: value);
  }

  Future<void> _editPreferredLocations() async {
    final profile = ref.read(profileProvider).employeeProfile;
    final value = await _showCollectionEditor(
      title: AppStrings.get('preferred_locations', lang()),
      hint: 'One city per line, e.g. Bangalore',
      initialValue: (profile?.preferredLocations ?? const []).join('\n'),
    );
    if (value == null) return;
    final locations = value
        .split('\n')
        .map((item) => item.trim())
        .where((item) => item.isNotEmpty)
        .toSet()
        .toList();
    await ref
        .read(profileProvider.notifier)
        .updateEmployeeProfile(preferredLocations: locations);
  }

  Future<void> _editAvailability() async {
    final options = <(String, bool, String)>[
      ('immediate', true, 'Immediately'),
      ('1_week', true, 'Within 1 week'),
      ('2_weeks', true, 'Within 2 weeks'),
      ('1_month', true, 'Within 1 month'),
      ('not_available', false, 'Currently not available'),
    ];
    final selected = await showDialog<(String, bool, String)>(
      context: context,
      builder: (dialogContext) => SimpleDialog(
        title: Text(AppStrings.get('availability', lang())),
        children: options
            .map((option) => SimpleDialogOption(
                  onPressed: () => Navigator.pop(dialogContext, option),
                  child: Text(option.$3,
                      style: const TextStyle(fontSize: 15)),
                ))
            .toList(),
      ),
    );
    if (selected == null) return;
    await ref.read(profileProvider.notifier).updateEmployeeProfile(
          isAvailable: selected.$2,
          noticePeriod: selected.$2 && selected.$1 != 'immediate'
              ? selected.$1
              : null,
        );
  }

  Future<void> _editExperiences() async {
    final profile = ref.read(profileProvider).employeeProfile;
    final value = await _showCollectionEditor(
      title: 'Work Experience',
      hint: 'One entry per line: Company | Role',
      initialValue: (profile?.experiences ?? const [])
          .map((item) => '${item.company} | ${item.role}')
          .join('\n'),
    );
    if (value == null) return;
    final now = DateTime.now().toIso8601String();
    final experiences = value.split('\n').map((line) {
      final parts = line.split('|').map((part) => part.trim()).toList();
      return <String, dynamic>{
        'id': 'experience-${parts.join('-').hashCode}',
        'company': parts.isNotEmpty ? parts.first : '',
        'role': parts.length > 1 ? parts[1] : '',
        'start_date': now,
        'is_current': true,
      };
    }).where((item) => item['company'] != '' && item['role'] != '').toList();
    await ref.read(profileProvider.notifier).updateEmployeeProfile(experiences: experiences);
  }

  Future<void> _editEducation() async {
    final profile = ref.read(profileProvider).employeeProfile;
    final result = await showDialog<List<Map<String, dynamic>>>(
      context: context,
      builder: (_) => _EducationDialog(
        initialEducation: profile?.education ?? const [],
      ),
    );
    if (result == null) return;
    await ref.read(profileProvider.notifier).updateEmployeeProfile(education: result);
  }

  Future<String?> _showCollectionEditor({
    required String title,
    required String hint,
    required String initialValue,
  }) async {
    return showDialog<String>(
      context: context,
      builder: (_) => _CollectionEditorDialog(
        title: title,
        hint: hint,
        initialValue: initialValue,
      ),
    );
  }

  Widget _buildCompletionCard(double score, String lang) {
    final int percent = (score * 100).toInt();
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFFE3F2FD),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        children: [
          CircularProgressIndicator(value: score, backgroundColor: Colors.white, color: AppColors.primary),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(AppStrings.get('profile_complete_title', lang, [percent.toString()]), 
                  style: const TextStyle(fontWeight: FontWeight.bold, color: AppColors.primary)),
                Text(AppStrings.get('profile_completion_msg', lang), 
                  style: const TextStyle(fontSize: 12, color: AppColors.primary)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildActionCard({required IconData icon, required String title, required String subtitle, required VoidCallback onTap, bool isHighlight = false, required String lang}) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: isHighlight ? AppColors.secondary.withOpacity(0.1) : Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: isHighlight ? AppColors.secondary : Colors.grey.shade200),
        ),
        child: Row(
          children: [
            Icon(icon, color: isHighlight ? AppColors.secondary : AppColors.primary),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: const TextStyle(fontWeight: FontWeight.bold)),
                  Text(subtitle, style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                ],
              ),
            ),
            const Icon(Icons.chevron_right, color: Colors.grey),
          ],
        ),
      ),
    );
  }

  Widget _buildSectionCard(String title, IconData icon, VoidCallback onTap) {
    return Container(
      margin: const EdgeInsets.only(top: 8),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: ListTile(
        leading: Icon(icon, color: AppColors.primary),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w500)),
        trailing: const Icon(Icons.add, color: AppColors.primary),
        onTap: onTap,
      ),
    );
  }

  Widget _buildLogoutButton(String lang) {
    return TextButton(
      onPressed: () => ref.read(authProvider.notifier).logout(),
      child: Text(AppStrings.get('logout', lang), style: const TextStyle(color: Colors.red, fontWeight: FontWeight.bold)),
    );
  }
}

const List<String> _educationLevels = [
  'SSLC',
  'PUC / 12th',
  'Diploma',
  'Bachelor\'s Degree',
  'Master\'s Degree',
  'PhD',
  'ITI',
  'Vocational Training',
  'Other',
];

class _EducationDialog extends StatefulWidget {
  const _EducationDialog({required this.initialEducation});
  final List<dynamic> initialEducation;

  @override
  State<_EducationDialog> createState() => _EducationDialogState();
}

class _EducationDialogState extends State<_EducationDialog> {
  late List<Map<String, dynamic>> _entries;

  @override
  void initState() {
    super.initState();
    _entries = widget.initialEducation.map<Map<String, dynamic>>((e) => {
      'degree': e['degree'] ?? '',
      'institution': e['institution'] ?? '',
      'field': e['field'] ?? '',
    }).toList();
    if (_entries.isEmpty) {
      _entries.add({'degree': '', 'institution': '', 'field': ''});
    }
  }

  void _addEntry() {
    setState(() => _entries.add({'degree': '', 'institution': '', 'field': ''}));
  }

  void _removeEntry(int index) {
    setState(() {
      _entries.removeAt(index);
      if (_entries.isEmpty) _entries.add({'degree': '', 'institution': '', 'field': ''});
    });
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Education'),
      content: SizedBox(
        width: double.maxFinite,
        child: ListView.builder(
          shrinkWrap: true,
          itemCount: _entries.length,
          itemBuilder: (context, index) {
            final entry = _entries[index];
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: entry['degree'].isNotEmpty ? entry['degree'] : null,
                          hint: const Text('Select qualification'),
                          isExpanded: true,
                          decoration: const InputDecoration(
                            border: OutlineInputBorder(),
                            contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                          ),
                          items: _educationLevels
                              .map((level) => DropdownMenuItem(value: level, child: Text(level)))
                              .toList(),
                          onChanged: (val) => setState(() => entry['degree'] = val ?? ''),
                        ),
                      ),
                      if (_entries.length > 1)
                        IconButton(
                          icon: const Icon(Icons.remove_circle_outline, color: Colors.red, size: 22),
                          onPressed: () => _removeEntry(index),
                        ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: TextEditingController(text: entry['institution']),
                    decoration: const InputDecoration(
                      hintText: 'Institution / College name',
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                    onChanged: (val) => entry['institution'] = val.trim(),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: TextEditingController(text: entry['field']),
                    decoration: const InputDecoration(
                      hintText: 'Field of study (optional)',
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                    onChanged: (val) => entry['field'] = val.trim(),
                  ),
                ],
              ),
            );
          },
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        TextButton(
          onPressed: _addEntry,
          child: const Text('+ Add More'),
        ),
        FilledButton(
          onPressed: () {
            final valid = _entries
                .where((e) => e['degree'].toString().isNotEmpty)
                .map((e) => {
                      'degree': e['degree'],
                      'institution': e['institution'],
                      'field': e['field'],
                    })
                .toList();
            Navigator.pop(context, valid);
          },
          child: const Text('Save'),
        ),
      ],
    );
  }
}

class _CollectionEditorDialog extends StatefulWidget {
  const _CollectionEditorDialog({
    required this.title,
    required this.hint,
    required this.initialValue,
  });

  final String title;
  final String hint;
  final String initialValue;

  @override
  State<_CollectionEditorDialog> createState() => _CollectionEditorDialogState();
}

class _CollectionEditorDialogState extends State<_CollectionEditorDialog> {
  late final TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.initialValue);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Text(widget.title),
      content: TextField(
        controller: _controller,
        minLines: 5,
        maxLines: 10,
        textCapitalization: TextCapitalization.sentences,
        decoration: InputDecoration(
          hintText: widget.hint,
          border: const OutlineInputBorder(),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: () => Navigator.pop(context, _controller.text),
          child: const Text('Save'),
        ),
      ],
    );
  }
}

class _ProfileShimmer extends StatelessWidget {
  const _ProfileShimmer();
  @override
  Widget build(BuildContext context) {
    return const Padding(
      padding: EdgeInsets.all(16),
      child: Column(children: [ShimmerLoading(width: double.infinity, height: 100), SizedBox(height: 16), ShimmerLoading(width: double.infinity, height: 60)]),
    );
  }
}
