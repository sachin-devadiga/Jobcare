import 'package:dio/dio.dart';

import 'api_service.dart';
import '../core/error.dart';
import '../models/payment_model.dart';

/// Payment service wired to the backend Razorpay architecture:
///
///   GET  /payments/plans/                     list active plans
///   POST /payments/create-order/              create a Razorpay order
///   POST /payments/verify/                    verify a Razorpay payment
///   GET  /payments/history/                   payment history
///   POST /payments/subscriptions/create/      create a subscription
///   GET  /payments/subscriptions/             list subscriptions
///   POST /payments/subscriptions/<id>/cancel/ cancel a subscription
///
/// No real transaction is initiated here; the order creation step only
/// succeeds when Razorpay keys are configured server-side.
class PaymentService {
  final ApiService _apiService;

  PaymentService(this._apiService);

  Map<String, dynamic> _payload(Response response) {
    final data = response.data;
    if (data is Map<String, dynamic>) {
      final payload = data['data'];
      if (payload is Map<String, dynamic>) return payload;
      return data;
    }
    return <String, dynamic>{};
  }

  List<Map<String, dynamic>> _results(Response response) {
    final data = response.data;
    if (data is Map<String, dynamic>) {
      final payload = data['data'];
      if (payload is Map<String, dynamic>) {
        final results = payload['results'];
        if (results is List) {
          return results.whereType<Map<String, dynamic>>().toList();
        }
      }
    }
    return [];
  }

  /// Creates a Razorpay order for a plan (employer-only endpoint).
  Future<RazorpayOrderModel> createOrder({
    required String planId,
    String paymentFor = 'subscription',
  }) async {
    try {
      final response = await _apiService.post(
        '/payments/create-order/',
        data: {'plan_id': planId, 'payment_for': paymentFor},
      );
      final payload = _payload(response);
      final orderJson = payload['order'] is Map<String, dynamic>
          ? payload['order'] as Map<String, dynamic>
          : payload;
      return RazorpayOrderModel.fromJson(orderJson);
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  /// Verifies a Razorpay payment server-side.
  Future<PaymentModel> verifyPayment({
    required String razorpayOrderId,
    required String razorpayPaymentId,
    required String razorpaySignature,
    String? planId,
  }) async {
    try {
      final response = await _apiService.post(
        '/payments/verify/',
        data: {
          'razorpay_order_id': razorpayOrderId,
          'razorpay_payment_id': razorpayPaymentId,
          'razorpay_signature': razorpaySignature,
          if (planId != null) 'plan_id': planId,
        },
      );
      return PaymentModel.fromJson(_payload(response));
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<List<PaymentModel>> getPaymentHistory({
    int page = 1,
    int limit = 20,
  }) async {
    try {
      final response = await _apiService.get(
        '/payments/history/',
        queryParameters: {'page': page, 'limit': limit},
      );
      return _results(response).map(PaymentModel.fromJson).toList();
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<List<SubscriptionPlan>> getSubscriptionPlans() async {
    try {
      final response = await _apiService.get('payments/plans/');
      final payload = _payload(response);
      dynamic plans;
      if (payload is List) {
        plans = payload;
      } else {
        plans = payload['plans'] ?? payload['results'] ?? const <dynamic>[];
      }
      return (plans as List<dynamic>)
          .whereType<Map<String, dynamic>>()
          .map(SubscriptionPlan.fromJson)
          .toList();
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<SubscriptionModel> subscribe({
    required String planId,
    bool autoRenew = false,
  }) async {
    try {
      final response = await _apiService.post(
        '/payments/subscriptions/create/',
        data: {'plan_id': planId, 'auto_renew': autoRenew},
      );
      return SubscriptionModel.fromJson(_payload(response));
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<List<SubscriptionModel>> getSubscriptions() async {
    try {
      final response = await _apiService.get('payments/subscriptions/');
      return _results(response).map(SubscriptionModel.fromJson).toList();
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  /// The most relevant subscription: active, then pending, then most recent.
  Future<SubscriptionModel?> getCurrentSubscription() async {
    final subscriptions = await getSubscriptions();
    for (final status in const ['active', 'pending']) {
      final match = subscriptions
          .where((s) => s.status == status)
          .toList();
      if (match.isNotEmpty) return match.first;
    }
    return subscriptions.isEmpty ? null : subscriptions.first;
  }

  Future<void> cancelSubscription(String id) async {
    try {
      await _apiService.post('payments/subscriptions/$id/cancel/');
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }
}
