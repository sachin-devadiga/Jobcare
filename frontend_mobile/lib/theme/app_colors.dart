import 'package:flutter/material.dart';

/// JOBCARE brand palette.
///
/// Derived from the approved brand logo: deep navy (trust, professionalism)
/// paired with a metallic gold accent (opportunity, care). Gold is an
/// *accent* — it never carries body text on light surfaces (contrast) and is
/// reserved for highlights, borders, badges and on-navy emphasis.
///
/// Every historical constant name is preserved so existing screens keep
/// compiling; only the values moved to the brand palette.
class AppColors {
  AppColors._();

  // ------------------------------------------------------------------
  // Brand scales
  // ------------------------------------------------------------------
  // Navy (primary)
  static const Color navy900 = Color(0xFF0B1B33);
  static const Color navy800 = Color(0xFF0F2240);
  static const Color navy700 = Color(0xFF13294B); // BRAND PRIMARY
  static const Color navy600 = Color(0xFF1C3A63);
  static const Color navy500 = Color(0xFF2A4D7E);
  static const Color navy400 = Color(0xFF4A6B96);
  static const Color navy300 = Color(0xFF7A94B5);
  static const Color navy200 = Color(0xFFA8B9CF);
  static const Color navy100 = Color(0xFFD7E0EC);
  static const Color navy50 = Color(0xFFEEF2F8);

  // Gold (accent)
  static const Color goldInk = Color(0xFF7A5A17); // AA text on light surfaces
  static const Color gold700 = Color(0xFFA97E22);
  static const Color gold600 = Color(0xFFC2932F);
  static const Color gold500 = Color(0xFFD4A944); // BRAND ACCENT
  static const Color gold400 = Color(0xFFE0BC5F);
  static const Color gold300 = Color(0xFFEAC86B);
  static const Color gold200 = Color(0xFFF2DCA0);
  static const Color gold100 = Color(0xFFF8EBCC);
  static const Color gold50 = Color(0xFFFCF5E3);

  // ------------------------------------------------------------------
  // Primary / Secondary / Accent (brand mapping)
  // ------------------------------------------------------------------
  static const Color primary = navy700;
  static const Color primaryLight = navy500;
  static const Color primaryDark = navy900;
  static const Color primaryGradientStart = navy800;
  static const Color primaryGradientEnd = navy600;

  static const Color secondary = gold500;
  static const Color secondaryLight = gold300;
  static const Color secondaryDark = gold700;

  static const Color accent = gold600;
  static const Color accentLight = gold400;
  static const Color accentDark = gold700;

  // ------------------------------------------------------------------
  // Semantic
  // ------------------------------------------------------------------
  static const Color success = Color(0xFF1E7A46);
  static const Color error = Color(0xFFC03530);

  // Semantic ink-on-tint pairs (AA on the tint below) — Stage 03 additions
  static const Color successInk = Color(0xFF145733);
  static const Color successSurface = Color(0xFFE3F2E9);
  static const Color errorInk = Color(0xFF8F231F);
  static const Color errorSurface = Color(0xFFFBEBEA);
  static const Color warningInk = Color(0xFF7A4C00);
  static const Color warningSurface = Color(0xFFF9EFE1);
  static const Color infoInk = Color(0xFF15517E);
  static const Color infoSurface = Color(0xFFE7F0F8);
  static const Color warning = Color(0xFFB26B00);
  static const Color info = Color(0xFF1E6FA8);

  // ------------------------------------------------------------------
  // Surfaces / Background
  // ------------------------------------------------------------------
  static const Color surfaceLight = Color(0xFFF6F7F9);
  static const Color surfaceDark = Color(0xFF12233B);
  static const Color backgroundLight = Color(0xFFF6F7F9);
  static const Color backgroundDark = Color(0xFF0D1B2E);

  // Card
  static const Color cardLight = Color(0xFFFFFFFF);
  static const Color cardDark = Color(0xFF16293F);
  static const Color cardGlassLight = Color(0xB3FFFFFF);
  static const Color cardGlassDark = Color(0xB316293F);

  // ------------------------------------------------------------------
  // Text
  // ------------------------------------------------------------------
  static const Color textPrimaryLight = Color(0xFF152238);
  static const Color textSecondaryLight = Color(0xFF5A6B80);
  static const Color textHintLight = Color(0xFF8A97A8);
  static const Color textPrimaryDark = Color(0xFFE9EDF3);
  static const Color textSecondaryDark = Color(0xFFA8B4C4);
  static const Color textHintDark = Color(0xFF6E7C90);

  // Divider
  static const Color dividerLight = Color(0xFFE4E8EE);
  static const Color dividerDark = Color(0xFF24384F);

  // Chip
  static const Color chipBackgroundLight = navy50;
  static const Color chipBackgroundDark = Color(0xFF1C3A63);

  // Shimmer (brand-tinted, subtle)
  static const Color shimmerBaseLight = Color(0xFFE8EBF0);
  static const Color shimmerHighlightLight = Color(0xFFF6F7F9);
  static const Color shimmerBaseDark = Color(0xFF1C2F47);
  static const Color shimmerHighlightDark = Color(0xFF263C57);

  // ------------------------------------------------------------------
  // Gradients (kept flat & cheap for low-end devices)
  // ------------------------------------------------------------------
  static const List<Color> primaryGradient = [
    primaryGradientStart,
    primaryGradientEnd,
  ];

  static const List<Color> accentGradient = [
    gold600,
    gold500,
  ];

  static const List<Color> successGradient = [
    success,
    Color(0xFF3C9A64),
  ];

  static const List<Color> infoGradient = [
    info,
    Color(0xFF4D93C4),
  ];

  static const List<Color> warningGradient = [
    warning,
    Color(0xFFD89A2E),
  ];

  static const List<Color> sunsetGradient = [
    Color(0xFFC2932F),
    Color(0xFFB26B00),
  ];

  static const List<Color> oceanGradient = [
    navy700,
    Color(0xFF2E6DA4),
  ];

  static const List<Color> glassGradient = [
    Color(0xB3FFFFFF),
    Color(0x80FFFFFF),
  ];

  static const List<Color> darkGlassGradient = [
    Color(0xB316293F),
    Color(0x8016293F),
  ];

  // ------------------------------------------------------------------
  // Chat
  // ------------------------------------------------------------------
  static const Color chatOwnBubble = primary;
  static const Color chatOtherBubble = Color(0xFFEEF2F8);

  // Notification categories
  static const Color notifJobMatch = primary;
  static const Color notifAppStatus = Color(0xFF1E6FA8);

  // Application status pill palette
  static const Color statusApplied = Color(0xFF64748B);
  static const Color statusUnderReview = Color(0xFF3B82C4);
  static const Color statusShortlisted = Color(0xFF7C4DA0);
  static const Color statusInterviewScheduled = Color(0xFF1E6FA8);
  static const Color statusSelected = Color(0xFF5C8A3C);
  static const Color statusOffered = Color(0xFFB26B00);
  static const Color statusHired = Color(0xFF2E5FA3);
  static const Color statusRejected = Color(0xFFC03530);
  static const Color statusWithdrawn = Color(0xFF8A97A8);

  // Legacy status colors (kept for backward compatibility)
  static const Color pending = Color(0xFFB26B00);
  static const Color approved = Color(0xFF1E7A46);
  static const Color rejected = Color(0xFFC03530);
  static const Color interviewed = Color(0xFF3B82C4);
  static const Color shortlisted = Color(0xFF7C4DA0);
  static const Color hired = Color(0xFF3C9A64);
  static const Color withdrawn = Color(0xFF8A97A8);

  // Social
  static const Color google = Color(0xFFDB4437);
  static const Color facebook = Color(0xFF4267B2);
  static const Color linkedin = Color(0xFF0077B5);
  static const Color twitter = Color(0xFF1DA1F2);
  static const Color whatsapp = Color(0xFF25D366);

  // Misc
  static const Color rust = Color(0xFFB7410E);
  static const Color verifiedGreen = Color(0xFF3B6D11);

  // Navy/Marigold theme colors (brand mapping kept for compatibility)
  static const Color navy = primary;
  static const Color marigold = secondary;
  static const Color paper = backgroundLight;
  static const Color ink = textPrimaryLight;

  // Legacy aliases
  static const Color indigo = primary;
  static const Color marigoldAmber = secondary;
  static const Color textPrimary = textPrimaryLight;
  static const Color textSecondary = textSecondaryLight;
  static const Color textHint = textHintLight;
  static const Color surface = surfaceLight;
  static const Color background = backgroundLight;

  /// Gold usable for small text on light backgrounds (AA).
  static const Color goldTextOnLight = goldInk;

  // Text aliases — Stage 03 additions
  static const Color textTertiary = textHintLight;
  static const Color grey200 = dividerLight;

  /// Gold usable on navy surfaces (AA large text / icons).
  static const Color goldOnNavy = gold400;

  // Derived ColorScheme
  static ColorScheme get lightColorScheme => const ColorScheme.light(
        primary: primary,
        secondary: gold600,
        onSecondary: Color(0xFF140F0A),
        surface: backgroundLight,
        onSurface: textPrimaryLight,
        error: error,
      );

  static ColorScheme get darkColorScheme => const ColorScheme.dark(
        primary: gold500,
        onPrimary: Color(0xFF152238),
        secondary: gold400,
        onSecondary: Color(0xFF0D1B2E),
        surface: surfaceDark,
        onSurface: textPrimaryDark,
        error: Color(0xFFE5726D),
        onError: Color(0xFF2A0A08),
      );
}
