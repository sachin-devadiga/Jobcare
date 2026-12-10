import 'package:flutter/material.dart';

import 'app_colors.dart';

/// JOBCARE layout tokens.
///
/// Tuned for Indian blue/grey-collar users on low-end Android devices:
///  - generous touch targets (48dp minimum, 56dp for primary actions)
///  - flat, cheap shadows (no expensive blurs in lists)
///  - a compact 4/8 spacing scale
class AppDimens {
  AppDimens._();

  // Spacing scale (4dp base)
  static const double space1 = 4;
  static const double space2 = 8;
  static const double space3 = 12;
  static const double space4 = 16;
  static const double space5 = 20;
  static const double space6 = 24;
  static const double space8 = 32;
  static const double space10 = 40;
  static const double space12 = 48;

  // Radii
  static const double radiusSm = 8;
  static const double radiusMd = 12;
  static const double radiusLg = 16;
  static const double radiusXl = 24;
  static const double radiusFull = 999;

  // Touch targets
  static const double touchTargetMin = 48;
  static const double buttonHeight = 52;
  static const double buttonHeightLg = 56;
  static const double inputHeight = 56;
  static const double appBarHeight = 56;
  static const double bottomNavHeight = 60;

  // Elevation (flat, performance-friendly)
  static const List<BoxShadow> shadowSm = [
    BoxShadow(
      color: Color(0x14132A4B),
      offset: Offset(0, 1),
      blurRadius: 3,
    ),
  ];

  static const List<BoxShadow> shadowMd = [
    BoxShadow(
      color: Color(0x1A132A4B),
      offset: Offset(0, 2),
      blurRadius: 8,
    ),
  ];

  static const List<BoxShadow> shadowGold = [
    BoxShadow(
      color: Color(0x29C2932F),
      offset: Offset(0, 2),
      blurRadius: 8,
    ),
  ];

  static List<BoxShadow> shadowWith(Color color, {double blur = 8, Offset offset = const Offset(0, 2)}) =>
      [BoxShadow(color: color, offset: offset, blurRadius: blur)];

  // Standard shape shortcuts
  static final BorderRadius rSm = BorderRadius.circular(radiusSm);
  static final BorderRadius rMd = BorderRadius.circular(radiusMd);
  static final BorderRadius rLg = BorderRadius.circular(radiusLg);

  /// Brand shadow for a colored container (navy-based by default).
  static List<BoxShadow> brandShadow({Color? base}) => shadowWith(
        (base ?? AppColors.primary).withValues(alpha: 0.25),
      );
}
