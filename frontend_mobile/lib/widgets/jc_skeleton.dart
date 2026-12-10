import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_dimens.dart';

/// A single skeleton block. Compose [JcSkeleton] widgets to mirror the layout
/// being loaded (cards, list rows, avatars...).
///
/// Uses a cheap static highlight pulse (opacity animation) instead of a
/// blur-based shimmer — noticeably lighter on low-end Android devices.
class JcSkeleton extends StatefulWidget {
  final double width;
  final double height;
  final double radius;
  final BorderRadius? borderRadius;

  const JcSkeleton({
    super.key,
    this.width = double.infinity,
    this.height = 16,
    this.radius = AppDimens.radiusSm,
    this.borderRadius,
  });

  @override
  State<JcSkeleton> createState() => _JcSkeletonState();
}

class _JcSkeletonState extends State<JcSkeleton>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1100),
  )..repeat(reverse: true);

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    return FadeTransition(
      opacity: Tween<double>(begin: dark ? 0.5 : 0.55, end: 1.0)
          .animate(CurvedAnimation(parent: _controller, curve: Curves.easeInOut)),
      child: Container(
        width: widget.width,
        height: widget.height,
        decoration: BoxDecoration(
          color: dark ? AppColors.shimmerBaseDark : AppColors.shimmerBaseLight,
          borderRadius: widget.borderRadius ??
              BorderRadius.circular(widget.radius),
        ),
      ),
    );
  }
}

/// Skeleton for a job-card-style list row.
class JcSkeletonListTile extends StatelessWidget {
  final double? width;
  const JcSkeletonListTile({super.key, this.width});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: width,
      padding: const EdgeInsets.all(AppDimens.space4),
      margin: const EdgeInsets.only(bottom: AppDimens.space3),
      decoration: BoxDecoration(
        color: Theme.of(context).cardColor,
        borderRadius: BorderRadius.circular(AppDimens.radiusLg),
        border: Border.all(
          color: Theme.of(context).brightness == Brightness.dark
              ? AppColors.dividerDark
              : AppColors.dividerLight,
        ),
      ),
      child: const Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          JcSkeleton(width: 48, height: 48, radius: AppDimens.radiusMd),
          SizedBox(width: AppDimens.space3),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                JcSkeleton(width: 180),
                SizedBox(height: AppDimens.space2),
                JcSkeleton(height: 12, width: 120),
                SizedBox(height: AppDimens.space2),
                JcSkeleton(height: 12, width: 90),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// A stack of skeleton rows for list loading states.
class JcSkeletonList extends StatelessWidget {
  final int itemCount;
  final bool horizontal;
  final double height;
  const JcSkeletonList({
    super.key,
    this.itemCount = 4,
    this.horizontal = false,
    this.height = 96,
  });

  @override
  Widget build(BuildContext context) {
    if (horizontal) {
      return SizedBox(
        height: height,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          physics: const NeverScrollableScrollPhysics(),
          padding: EdgeInsets.zero,
          itemCount: itemCount,
          separatorBuilder: (_, __) => const SizedBox(width: 12),
          itemBuilder: (_, __) => const JcSkeletonListTile(width: 260),
        ),
      );
    }
    return Column(
      children: List.generate(itemCount, (_) => const JcSkeletonListTile()),
    );
  }
}
