import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import '../theme/app_colors.dart';

/// JOBCARE brand logo.
///
/// Renders the approved brand mark (gold arc, handshake, cradling palm) from
/// the bundled vector asset so it stays crisp at any size. `full` adds the
/// navy wordmark and tagline.
class BrandLogo extends StatelessWidget {
  final bool full;
  final double size;
  final Color? placeholderColor;

  const BrandLogo({
    super.key,
    this.full = false,
    this.size = 120,
    this.placeholderColor,
  });

  static const String _markAsset = 'assets/images/logo-mark.svg';
  static const String _fullAsset = 'assets/images/logo-full.svg';

  @override
  Widget build(BuildContext context) {
    final asset = full ? _fullAsset : _markAsset;
    return SvgPicture.asset(
      asset,
      width: full ? size * 1.4 : size,
      height: full ? size * (660 / 720) * 1.4 : size,
      placeholderBuilder: (context) => SizedBox(
        width: size,
        height: size,
        child: Center(
          child: Text(
            'JC',
            style: TextStyle(
              color: placeholderColor ?? AppColors.primary,
              fontWeight: FontWeight.w800,
              fontSize: size * 0.3,
            ),
          ),
        ),
      ),
    );
  }
}
