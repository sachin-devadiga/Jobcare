import 'dart:convert';

/// Tolerant parsing helpers (backend + legacy field names).
String? _asString(dynamic v) => v?.toString();
DateTime? _asDate(dynamic v) {
  if (v == null) return null;
  return DateTime.tryParse(v.toString());
}
double? _asDouble(dynamic v) {
  if (v == null) return null;
  if (v is num) return v.toDouble();
  return double.tryParse(v.toString());
}
int? _asInt(dynamic v) {
  if (v == null) return null;
  if (v is num) return v.toInt();
  return int.tryParse(v.toString());
}

enum PaymentStatus {
  pending,
  success,
  failed,
  refunded,
  cancelled;

  String get value {
    switch (this) {
      case PaymentStatus.pending:
        return 'pending';
      case PaymentStatus.success:
        return 'success';
      case PaymentStatus.failed:
        return 'failed';
      case PaymentStatus.refunded:
        return 'refunded';
      case PaymentStatus.cancelled:
        return 'cancelled';
    }
  }

  static PaymentStatus fromString(String value) {
    switch (value.toLowerCase()) {
      case 'pending':
        return PaymentStatus.pending;
      case 'success':
      case 'paid':
      case 'captured':
        return PaymentStatus.success;
      case 'failed':
        return PaymentStatus.failed;
      case 'refunded':
        return PaymentStatus.refunded;
      case 'cancelled':
        return PaymentStatus.cancelled;
      default:
        return PaymentStatus.pending;
    }
  }
}

/// Mirrors the backend Payment model / PaymentSerializer:
///   id, user, subscription, payment_for, razorpay_order_id,
///   razorpay_payment_id, razorpay_signature, amount, currency, status,
///   payment_data, created_at, updated_at
class PaymentModel {
  final String id;
  final String userId;
  final String? subscriptionId;
  final String? paymentFor;
  final double amount;
  final String currency;
  final PaymentStatus status;
  final String? razorpayOrderId;
  final String? razorpayPaymentId;
  final String? razorpaySignature;
  final Map<String, dynamic>? paymentData;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  const PaymentModel({
    required this.id,
    required this.userId,
    this.subscriptionId,
    this.paymentFor,
    required this.amount,
    this.currency = 'INR',
    this.status = PaymentStatus.pending,
    this.razorpayOrderId,
    this.razorpayPaymentId,
    this.razorpaySignature,
    this.paymentData,
    this.createdAt,
    this.updatedAt,
  });

  factory PaymentModel.fromJson(Map<String, dynamic> json) {
    return PaymentModel(
      id: _asString(json['id']) ?? '',
      userId: _asString(json['user']) ?? '',
      subscriptionId: _asString(json['subscription']),
      paymentFor: _asString(json['payment_for']),
      amount: _asDouble(json['amount']) ?? 0,
      currency: _asString(json['currency']) ?? 'INR',
      status: PaymentStatus.fromString(
          _asString(json['status']) ?? 'pending'),
      razorpayOrderId: _asString(json['razorpay_order_id']),
      razorpayPaymentId: _asString(json['razorpay_payment_id']),
      razorpaySignature: _asString(json['razorpay_signature']),
      paymentData: json['payment_data'] is Map<String, dynamic>
          ? json['payment_data'] as Map<String, dynamic>
          : null,
      createdAt: _asDate(json['created_at']),
      updatedAt: _asDate(json['updated_at']),
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'user': userId,
    'subscription': subscriptionId,
    'payment_for': paymentFor,
    'amount': amount,
    'currency': currency,
    'status': status.value,
    'razorpay_order_id': razorpayOrderId,
    'razorpay_payment_id': razorpayPaymentId,
    'razorpay_signature': razorpaySignature,
    'payment_data': paymentData,
    'created_at': createdAt?.toIso8601String(),
    'updated_at': updatedAt?.toIso8601String(),
  };
}

/// Mirrors the backend SubscriptionPlan model / SubscriptionPlanSerializer:
///   id, name, plan_type, description, price, billing_cycle, credits,
///   is_active, features, sort_order, created_at, updated_at
class SubscriptionPlan {
  final String id;
  final String name;
  final String description;
  final double price;
  final String? planType;
  final String? billingCycle;
  final int? credits;
  final List<String> features;
  final bool isActive;
  final int? sortOrder;
  final DateTime? createdAt;

  const SubscriptionPlan({
    required this.id,
    required this.name,
    this.description = '',
    required this.price,
    this.planType,
    this.billingCycle,
    this.credits,
    this.features = const [],
    this.isActive = true,
    this.sortOrder,
    this.createdAt,
  });

  factory SubscriptionPlan.fromJson(Map<String, dynamic> json) {
    final featuresRaw = json['features'];
    return SubscriptionPlan(
      id: _asString(json['id']) ?? '',
      name: _asString(json['name']) ?? '',
      description: _asString(json['description']) ?? '',
      price: _asDouble(json['price']) ?? 0,
      planType: _asString(json['plan_type']),
      billingCycle: _asString(json['billing_cycle']),
      credits: _asInt(json['credits']),
      features: featuresRaw is List
          ? featuresRaw.map((e) => e.toString()).toList()
          : const [],
      isActive: json['is_active'] as bool? ?? true,
      sortOrder: _asInt(json['sort_order']),
      createdAt: _asDate(json['created_at']),
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'description': description,
    'price': price,
    'plan_type': planType,
    'billing_cycle': billingCycle,
    'credits': credits,
    'features': features,
    'is_active': isActive,
    'sort_order': sortOrder,
    'created_at': createdAt?.toIso8601String(),
  };
}

/// Mirrors the backend Subscription model / SubscriptionSerializer:
///   id, user, plan, plan_details, status, credits_remaining, start_date,
///   end_date, cancelled_at, auto_renew, created_at, updated_at
class SubscriptionModel {
  final String id;
  final String userId;
  final String? planId;
  final SubscriptionPlan? plan;
  final String status;
  final int? creditsRemaining;
  final DateTime? startDate;
  final DateTime? endDate;
  final DateTime? cancelledAt;
  final bool isAutoRenew;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  const SubscriptionModel({
    required this.id,
    required this.userId,
    this.planId,
    this.plan,
    this.status = 'pending',
    this.creditsRemaining,
    this.startDate,
    this.endDate,
    this.cancelledAt,
    this.isAutoRenew = false,
    this.createdAt,
    this.updatedAt,
  });

  factory SubscriptionModel.fromJson(Map<String, dynamic> json) {
    final planDetails = json['plan_details'];
    final rawPlan = planDetails is Map<String, dynamic>
        ? planDetails
        : (json['plan'] is Map<String, dynamic>
            ? json['plan'] as Map<String, dynamic>
            : null);
    return SubscriptionModel(
      id: _asString(json['id']) ?? '',
      userId: _asString(json['user']) ?? '',
      planId: _asString(json['plan']),
      plan: rawPlan != null ? SubscriptionPlan.fromJson(rawPlan) : null,
      status: _asString(json['status']) ?? 'pending',
      creditsRemaining: _asInt(json['credits_remaining']),
      startDate: _asDate(json['start_date']),
      endDate: _asDate(json['end_date']),
      cancelledAt: _asDate(json['cancelled_at']),
      isAutoRenew: json['auto_renew'] as bool? ?? false,
      createdAt: _asDate(json['created_at']),
      updatedAt: _asDate(json['updated_at']),
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'user': userId,
    'plan': planId,
    'plan_details': plan?.toJson(),
    'status': status,
    'credits_remaining': creditsRemaining,
    'start_date': startDate?.toIso8601String(),
    'end_date': endDate?.toIso8601String(),
    'cancelled_at': cancelledAt?.toIso8601String(),
    'auto_renew': isAutoRenew,
    'created_at': createdAt?.toIso8601String(),
    'updated_at': updatedAt?.toIso8601String(),
  };
}

/// Razorpay order payload returned by POST /payments/create-order/.
class RazorpayOrderModel {
  final String orderId;
  final String? keyId;
  final double amount;
  final String currency;
  final String? receipt;

  const RazorpayOrderModel({
    required this.orderId,
    this.keyId,
    required this.amount,
    this.currency = 'INR',
    this.receipt,
  });

  factory RazorpayOrderModel.fromJson(Map<String, dynamic> json) {
    return RazorpayOrderModel(
      orderId: _asString(json['order_id'] ?? json['razorpay_order_id'] ?? json['id']) ?? '',
      keyId: _asString(json['key_id'] ?? json['keyId']),
      amount: _asDouble(json['amount']) ?? 0,
      currency: _asString(json['currency']) ?? 'INR',
      receipt: _asString(json['receipt']),
    );
  }
}

String jsonEncodeDynamic(dynamic value) => jsonEncode(value);
