import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../providers/providers.dart';
import '../providers/job_provider.dart';
import '../providers/profile_provider.dart';
import '../models/job_model.dart';
import '../models/category_model.dart';
import '../routes/route_names.dart';
import '../theme/app_colors.dart';
import '../theme/app_dimens.dart';
import '../widgets/job_card.dart';
import '../widgets/category_chip.dart';
import '../widgets/jc_skeleton.dart';
import '../widgets/search_bar_widget.dart';
import '../core/localization.dart';

/// Redesigned employee home screen (Stage 03):
/// greeting + profile completion, location, search, voice hero,
/// urgent hiring rail, jobs near you, recommended, latest, categories,
/// recently viewed, saved.
class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(jobProvider.notifier).refreshAll();
      ref.read(locationProvider.notifier).getCurrentLocation();
      ref.read(notificationProvider.notifier).fetchUnreadCount();
      ref.read(profileProvider.notifier).fetchEmployeeProfile();
      ref.read(jobProvider.notifier).fetchSavedJobs();
      ref.read(jobProvider.notifier).fetchRecentlyViewed();
    });
  }

  String _greeting(String lang) {
    final hour = DateTime.now().hour;
    if (hour < 12) return AppStrings.get('good_morning', lang);
    if (hour < 17) return AppStrings.get('good_afternoon', lang);
    return AppStrings.get('good_evening', lang);
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authProvider);
    final jobState = ref.watch(jobProvider);
    final locationState = ref.watch(locationProvider);
    final profile = ref.watch(profileProvider);
    final lang = ref.watch(languageProvider);
    final user = authState.user;

    return Scaffold(
      backgroundColor: AppColors.backgroundLight,
      body: RefreshIndicator(
        color: AppColors.primary,
        onRefresh: () async {
          await ref.read(jobProvider.notifier).refreshAll();
          ref.read(notificationProvider.notifier).fetchUnreadCount();
        },
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(),
          slivers: [
            // ---------- Header ----------
            SliverToBoxAdapter(
              child: Container(
                decoration: const BoxDecoration(
                  color: AppColors.primary,
                  borderRadius: BorderRadius.only(
                    bottomLeft: Radius.circular(24),
                    bottomRight: Radius.circular(24),
                  ),
                ),
                padding: const EdgeInsets.fromLTRB(20, 12, 20, 22),
                child: SafeArea(
                  bottom: false,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  '${_greeting(lang)}, ${user?.name.split(' ').first ?? ''} 👋',
                                  style: const TextStyle(
                                    fontSize: 20,
                                    fontWeight: FontWeight.w800,
                                    color: Colors.white,
                                  ),
                                ),
                                const SizedBox(height: 4),
                                Row(
                                  children: [
                                    const Icon(Icons.location_on_rounded,
                                        size: 14, color: AppColors.gold300),
                                    const SizedBox(width: 4),
                                    Flexible(
                                      child: Text(
                                        locationState.city?.isNotEmpty == true
                                            ? locationState.city!
                                            : AppStrings.get('location_not_set', lang),
                                        style: const TextStyle(
                                          fontSize: 12.5,
                                          color: AppColors.navy100,
                                        ),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                          _HeaderIcon(
                            icon: Icons.notifications_none_rounded,
                            badge: ref.watch(notificationProvider).unreadCount > 0,
                            onTap: () => context.push(RouteNames.notifications),
                          ),
                          const SizedBox(width: 8),
                          _HeaderIcon(
                            icon: Icons.help_outline_rounded,
                            onTap: () => context.push(RouteNames.voiceHelp),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      SearchBarWidget(
                        onSubmitted: (query) {
                          if (query.isNotEmpty) {
                            context.push('${RouteNames.searchResults}?query=$query');
                          }
                        },
                      ),
                    ],
                  ),
                ),
              ),
            ),

            SliverPadding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              sliver: SliverList(
                delegate: SliverChildListDelegate([
                  // ---------- Profile completion ----------
                  _buildProfileCompletion(context, profile, lang),

                  // ---------- Voice hero ----------
                  const SizedBox(height: 16),
                  _buildVoiceHero(lang),

                  // ---------- Quick status strip ----------
                  const SizedBox(height: 20),
                  _buildStatusStrip(context),

                  // ---------- Urgent hiring ----------
                  _sectionHeader(
                    AppStrings.get('urgent_hiring', lang),
                    onSeeAll: () => context.push(
                      '${RouteNames.jobs}?filter=urgent',
                    ),
                  ),
                  const SizedBox(height: 4),
                  _buildUrgentRail(jobState),

                  // ---------- Jobs near you ----------
                  const SizedBox(height: 4),
                  _sectionHeader(
                    AppStrings.get('near_you', lang),
                    onSeeAll: () =>
                        context.push('${RouteNames.jobs}?filter=nearby'),
                  ),
                  const SizedBox(height: 12),
                  _buildNearbyRail(jobState),

                  // ---------- Categories ----------
                  const SizedBox(height: 16),
                  _sectionHeader(
                    AppStrings.get('job_categories', lang),
                    onSeeAll: () => context.push(RouteNames.jobs),
                  ),
                  const SizedBox(height: 12),
                  _buildCategoryRail(context, jobState),

                  // ---------- Jobs for you ----------
                  const SizedBox(height: 16),
                  _sectionHeader(
                    AppStrings.get('jobs_for_you', lang),
                    onSeeAll: () => context.push(RouteNames.jobs),
                  ),
                  const SizedBox(height: 12),
                  _buildRecommendedList(jobState),

                  // ---------- Latest jobs ----------
                  const SizedBox(height: 16),
                  _sectionHeader(
                    AppStrings.get('latest_jobs', lang),
                    onSeeAll: () =>
                        context.push('${RouteNames.jobs}?filter=latest'),
                  ),
                  const SizedBox(height: 12),
                  _buildLatestRail(jobState),

                  // ---------- Recently viewed ----------
                  if (jobState.recentlyViewed.isNotEmpty) ...[
                    const SizedBox(height: 16),
                    _sectionHeader(
                      AppStrings.get('recently_viewed', lang),
                    ),
                    const SizedBox(height: 12),
                    _buildRecentlyViewedRail(context, jobState),
                  ],

                  const SizedBox(height: 120),
                ]),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _sectionHeader(String title, {VoidCallback? onSeeAll}) {
    return Padding(
      padding: const EdgeInsets.only(top: 12, bottom: 8),
      child: Row(
        children: [
          Container(
            width: 4,
            height: 18,
            decoration: BoxDecoration(
              color: AppColors.gold500,
              borderRadius: BorderRadius.circular(2),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              title,
              style: const TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w800,
                color: AppColors.textPrimary,
              ),
            ),
          ),
          if (onSeeAll != null)
            GestureDetector(
              onTap: onSeeAll,
              child: Row(
                children: [
                  Text(
                    AppStrings.get('see_all', ref.read(languageProvider)),
                    style: const TextStyle(
                      color: AppColors.primary,
                      fontWeight: FontWeight.w600,
                      fontSize: 13,
                    ),
                  ),
                  const Icon(Icons.chevron_right_rounded,
                      size: 18, color: AppColors.primary),
                ],
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildProfileCompletion(
      BuildContext context, ProfileState profile, String lang) {
    final profileData = profile.employeeProfile;
    if (profileData == null) return const SizedBox.shrink();
    final rawScore = profileData.profileCompletionScore > 0
        ? profileData.profileCompletionScore
        : profileData.completionScore;
    final score = (rawScore <= 1 ? rawScore * 100 : rawScore).round();
    if (score >= 90) return const SizedBox.shrink();
    return Container(
      margin: const EdgeInsets.only(top: 16),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppDimens.radiusMd),
        border: Border.all(color: AppColors.gold200),
        boxShadow: AppDimens.shadowSm,
      ),
      child: Row(
        children: [
          Stack(
            alignment: Alignment.center,
            children: [
              SizedBox(
                width: 46,
                height: 46,
                child: CircularProgressIndicator(
                  value: score / 100,
                  strokeWidth: 5,
                  backgroundColor: AppColors.navy50,
                  valueColor: const AlwaysStoppedAnimation(AppColors.gold500),
                ),
              ),
              Text(
                '$score%',
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: AppColors.goldInk,
                ),
              ),
            ],
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  AppStrings.get('profile_complete_title', lang, ['$score']),
                  style: const TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  AppStrings.get('profile_completion_msg', lang),
                  style: const TextStyle(
                    fontSize: 12,
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          TextButton(
            onPressed: () => context.push(RouteNames.editProfile),
            style: TextButton.styleFrom(
              backgroundColor: AppColors.gold500,
              foregroundColor: AppColors.navy900,
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(8),
              ),
            ),
            child: Text(
              AppStrings.get('complete_profile', lang),
              style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildVoiceHero(String lang) {
    return GestureDetector(
      onTap: () => context.push(RouteNames.voiceAssistant),
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            colors: AppColors.primaryGradient,
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
          borderRadius: BorderRadius.circular(AppDimens.radiusLg),
          boxShadow: AppDimens.brandShadow(),
        ),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    AppStrings.get('hero_title', lang),
                    style: const TextStyle(
                        color: Colors.white,
                        fontSize: 21,
                        fontWeight: FontWeight.w900),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    lang == 'hi'
                        ? '"बैंगलोर में ड्राइवर जॉब 20000"'
                        : '"Driver job in Bangalore 20000"',
                    style: TextStyle(
                        color: Colors.white.withOpacity(0.75),
                        fontSize: 12.5,
                        fontStyle: FontStyle.italic),
                  ),
                ],
              ),
            ),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: const BoxDecoration(
                  color: AppColors.gold500, shape: BoxShape.circle),
              child: const Icon(Icons.mic_rounded,
                  color: AppColors.navy900, size: 30),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStatusStrip(BuildContext context) {
    return Row(
      children: [
        _StatusTile(
          icon: Icons.apartment_rounded,
          label: AppStrings.get('applied', ref.read(languageProvider)),
          color: AppColors.primary,
          onTap: () => context.push(RouteNames.applications),
        ),
        _StatusTile(
          icon: Icons.bookmark_rounded,
          label: AppStrings.get('saved', ref.read(languageProvider)),
          color: AppColors.gold600,
          onTap: () => context.push(RouteNames.savedJobs),
        ),
        _StatusTile(
          icon: Icons.event_available_rounded,
          label: AppStrings.get('interviews', ref.read(languageProvider)),
          color: AppColors.success,
          onTap: () => context.push(RouteNames.interviewSchedule),
        ),
      ],
    );
  }

  Widget _buildUrgentRail(JobState state) {
    if (state.isUrgentLoading) {
      return const JcSkeletonList(horizontal: true, itemCount: 2, height: 160);
    }
    final source = state.urgentJobs.isNotEmpty ? state.urgentJobs : state.latestJobs;
    final urgent = source.take(8).toList();
    if (urgent.isEmpty) return const SizedBox.shrink();
    return SizedBox(
      height: 168,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        physics: const BouncingScrollPhysics(),
        itemCount: urgent.length,
        separatorBuilder: (_, __) => const SizedBox(width: 12),
        itemBuilder: (context, index) => JobCard(
          job: urgent[index],
          isFullWidth: false,
          onTap: () => context.push('${RouteNames.jobDetail}/${urgent[index].id}'),
        ),
      ),
    );
  }

  Widget _buildNearbyRail(JobState state) {
    if (state.isNearbyLoading) {
      return const JcSkeletonList(horizontal: true, itemCount: 2, height: 150);
    }
    // Without a precise location, still show real jobs instead of an empty rail.
    final source = state.nearbyJobs.isNotEmpty ? state.nearbyJobs : state.latestJobs;
    if (source.isEmpty) {
      return Container(
        height: 44,
        alignment: Alignment.centerLeft,
        child: Text(
          AppStrings.get('location_not_set', ref.read(languageProvider)),
          style: const TextStyle(color: AppColors.textTertiary, fontSize: 13),
        ),
      );
    }
    final nearby = source.take(8).toList();
    return SizedBox(
      height: 168,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        physics: const BouncingScrollPhysics(),
        itemCount: nearby.length,
        separatorBuilder: (_, __) => const SizedBox(width: 12),
        itemBuilder: (context, index) => JobCard(
          job: nearby[index],
          isFullWidth: false,
          onTap: () => context.push('${RouteNames.jobDetail}/${nearby[index].id}'),
        ),
      ),
    );
  }

  Widget _buildCategoryRail(BuildContext context, JobState state) {
    if (state.categories.isEmpty) {
      // Show a quiet empty message rather than an endless skeleton or error
      // banner under the Job Categories heading.
      return Container(
        height: 64,
        alignment: Alignment.centerLeft,
        padding: const EdgeInsets.symmetric(horizontal: 8),
        child: Text(
          AppStrings.get('no_jobs_found', ref.read(languageProvider)),
          style: const TextStyle(color: AppColors.textTertiary, fontSize: 13),
        ),
      );
    }
    return SizedBox(
      height: 110,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        physics: const BouncingScrollPhysics(),
        itemCount: state.categories.take(12).length,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (context, index) {
          final CategoryModel category = state.categories[index];
          return CategoryChip(
            category: category,
            onTap: () =>
                context.push('${RouteNames.jobs}?category=${category.id}'),
          );
        },
      ),
    );
  }

  Widget _buildRecommendedList(JobState state) {
    if (state.isRecommendedLoading && state.recommendedJobs.isEmpty) {
      return const JcSkeletonList(itemCount: 3, height: 150);
    }
    if (state.recommendedJobs.isEmpty) {
      // Fall back to latest jobs so the section is never an empty stub.
      return _buildJobVerticalList(state.latestJobs.isNotEmpty
          ? state.latestJobs.take(4).toList()
          : const <JobModel>[]);
    }
    return _buildJobVerticalList(state.recommendedJobs.take(5).toList());
  }

  Widget _buildJobVerticalList(List<JobModel> jobs) {
    if (jobs.isEmpty) return const SizedBox.shrink();
    return Column(
      children: jobs
          .map((job) => Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: JobCard(
                  job: job,
                  isFullWidth: true,
                  onTap: () {
                    ref.read(jobProvider.notifier).viewJob(job);
                    context.push('${RouteNames.jobDetail}/${job.id}');
                  },
                ),
              ))
          .toList(),
    );
  }

  Widget _buildLatestRail(JobState state) {
    if (state.latestJobs.isEmpty) return const SizedBox.shrink();
    return SizedBox(
      height: 168,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        physics: const BouncingScrollPhysics(),
        itemCount: state.latestJobs.take(10).length,
        separatorBuilder: (_, __) => const SizedBox(width: 12),
        itemBuilder: (context, index) => JobCard(
          job: state.latestJobs[index],
          isFullWidth: false,
          onTap: () => context
              .push('${RouteNames.jobDetail}/${state.latestJobs[index].id}'),
        ),
      ),
    );
  }

  Widget _buildRecentlyViewedRail(BuildContext context, JobState state) {
    return SizedBox(
      height: 168,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        physics: const BouncingScrollPhysics(),
        itemCount: state.recentlyViewed.take(10).length,
        separatorBuilder: (_, __) => const SizedBox(width: 12),
        itemBuilder: (context, index) => JobCard(
          job: state.recentlyViewed[index],
          isFullWidth: false,
          onTap: () => context.push(
              '${RouteNames.jobDetail}/${state.recentlyViewed[index].id}'),
        ),
      ),
    );
  }
}

class _HeaderIcon extends StatelessWidget {
  final IconData icon;
  final VoidCallback onTap;
  final bool badge;

  const _HeaderIcon({required this.icon, required this.onTap, this.badge = false});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Stack(
        children: [
          Container(
            padding: const EdgeInsets.all(9),
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.12),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, size: 22, color: Colors.white),
          ),
          if (badge)
            Positioned(
              right: 6,
              top: 6,
              child: Container(
                width: 8,
                height: 8,
                decoration: BoxDecoration(
                  color: AppColors.gold500,
                  shape: BoxShape.circle,
                  border: Border.all(color: AppColors.primary, width: 1.5),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _StatusTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;

  const _StatusTile({
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          margin: const EdgeInsets.symmetric(horizontal: 5),
          padding: const EdgeInsets.symmetric(vertical: 12),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(AppDimens.radiusMd),
            border: Border.all(color: AppColors.grey200),
            boxShadow: AppDimens.shadowSm,
          ),
          child: Column(
            children: [
              Icon(icon, size: 22, color: color),
              const SizedBox(height: 6),
              Text(
                label,
                style: const TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textSecondary,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

