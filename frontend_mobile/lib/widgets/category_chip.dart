import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/category_model.dart';
import '../theme/app_colors.dart';
import '../providers/providers.dart';

class CategoryChip extends ConsumerWidget {
  final CategoryModel category;
  final VoidCallback? onTap;

  const CategoryChip({
    super.key,
    required this.category,
    this.onTap,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final lang = ref.watch(languageProvider);
    final textTheme = Theme.of(context).textTheme;
    
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 104,
        margin: const EdgeInsets.only(right: 12, top: 4, bottom: 4),
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20),
          boxShadow: [
            BoxShadow(
              color: AppColors.primary.withOpacity(0.04),
              blurRadius: 10,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Container(
              width: 42,
              height: 42,
              decoration: BoxDecoration(
                color: AppColors.surface,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Icon(
                _getCategoryIcon(category.name),
                color: AppColors.primary,
                size: 24,
              ),
            ),
            const SizedBox(height: 6),
            SizedBox(
              width: double.infinity,
              child: Text(
                _getLocalizedCategoryName(category.name, lang),
                textAlign: TextAlign.center,
                style: textTheme.bodySmall?.copyWith(
                  fontWeight: FontWeight.w800,
                  color: AppColors.primary,
                  fontSize: 12.5,
                ) ?? const TextStyle(
                  fontWeight: FontWeight.w800,
                  color: AppColors.primary,
                  fontSize: 12.5,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              lang == 'en'
                  ? '${category.jobCount} Jobs'
                  : (lang == 'hi' ? '${category.jobCount} नौकरियां' : '${category.jobCount}'),
              textAlign: TextAlign.center,
              style: textTheme.labelSmall?.copyWith(
                fontWeight: FontWeight.w600,
                color: AppColors.textSecondary,
                fontSize: 11,
              ) ?? const TextStyle(
                fontWeight: FontWeight.w600,
                color: AppColors.textSecondary,
                fontSize: 11,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ],
        ),
      ),
    );
  }

  String _getLocalizedCategoryName(String name, String lang) {
    if (lang == 'en') return name;
    
    final map = {
      'Construction': {'hi': 'निर्माण', 'kn': 'ನಿರ್ಮಾಣ'},
      'Delivery': {'hi': 'डिलीवरी', 'kn': 'ಡೆಲಿವರಿ'},
      'Driver': {'hi': 'ड्राइवर', 'kn': 'ಚಾಲಕ'},
      'Cleaning': {'hi': 'सफाई', 'kn': 'ಶುಚಿಗolah'},
      'Security': {'hi': 'सुरक्षा', 'kn': 'ಭದ್ರತೆ'},
      'Cooking': {'hi': 'खाना बनाना', 'kn': 'ಅಡುಗೆ'},
      'Warehouse': {'hi': 'गोदाम', 'kn': 'ಗೋದಾಮು'},
      'Factory': {'hi': 'फैक्ट्री', 'kn': 'ಕಾರ్ఖaneo'},
      'Retail': {'hi': 'रिटेल', 'kn': 'ಚಿಲ್ಲರೆ mercado'},
    };
    
    return map[name]?[lang] ?? name;
  }

  IconData _getCategoryIcon(String name) {
    switch (name.toLowerCase()) {
      case 'construction': return Icons.construction_rounded;
      case 'delivery': return Icons.delivery_dining_rounded;
      case 'driver': return Icons.directions_car_rounded;
      case 'cleaning': return Icons.cleaning_services_rounded;
      case 'security': return Icons.security_rounded;
      case 'cooking': return Icons.restaurant_rounded;
      case 'plumbing': return Icons.plumbing_rounded;
      case 'electrical': return Icons.electrical_services_rounded;
      case 'warehouse': return Icons.inventory_2_rounded;
      case 'factory': return Icons.factory_rounded;
      case 'retail': return Icons.store_rounded;
      default: return Icons.work_rounded;
    }
  }
}