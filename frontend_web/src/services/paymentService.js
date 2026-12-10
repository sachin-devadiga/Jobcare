import api from './api';

/**
 * Payments service — wired to the existing Django Razorpay architecture:
 *
 *   GET  /payments/plans/                       list active plans
 *   POST /payments/subscriptions/create/        create a subscription record
 *   POST /payments/subscriptions/{id}/cancel/   cancel a subscription
 *   GET  /payments/subscriptions/               current user's subscriptions
 *   POST /payments/create-order/                create a Razorpay order
 *   POST /payments/verify/                      verify a Razorpay payment
 *   GET  /payments/history/                     payment history ("invoices")
 *
 * No real payment is ever initiated here: the checkout step only runs when
 * the backend returns a Razorpay order (which requires configured keys) and
 * the Razorpay checkout script is available.
 */

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

export const getPlans = async () => {
  const { data } = await api.get('/payments/plans');
  return data?.data ?? [];
};

export const getSubscriptions = async () => {
  const { data } = await api.get('/payments/subscriptions');
  const list = data?.data ?? [];
  // Prefer the active/pending subscription; fall back to the most recent.
  const current =
    list.find((s) => s.status === 'active') ||
    list.find((s) => s.status === 'pending') ||
    list[0] ||
    null;
  if (current) {
    return {
      ...current,
      plan: current.plan_details || current.plan,
      renewalDate: current.end_date,
      endDate: current.end_date,
    };
  }
  return null;
};

export const getCurrentSubscription = getSubscriptions;

export const subscribe = async (planId, paymentMethodId) => {
  const { data } = await api.post('/payments/subscriptions/create', {
    plan_id: planId,
    auto_renew: false,
  });
  return data;
};

export const cancelSubscription = async (subscriptionId) => {
  const id = subscriptionId || (await getSubscriptions())?.id;
  if (!id) throw new Error('No active subscription to cancel');
  const { data } = await api.post(`/payments/subscriptions/${id}/cancel`);
  return data;
};

export const getPaymentHistory = async (params = {}) => {
  const { data } = await api.get('/payments/history', { params });
  const results = data?.data?.results || [];
  return results.map((p) => ({
    id: p.id,
    invoiceNumber: p.razorpay_order_id || p.id,
    createdAt: p.created_at,
    amount: p.amount,
    currency: p.currency || 'INR',
    status: p.status,
    razorpayPaymentId: p.razorpay_payment_id,
  }));
};

// Kept for backward compatibility with the existing page import.
export const getInvoices = getPaymentHistory;

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
    return undefined;
  });

/**
 * Creates a Razorpay order for a paid plan and (if the Razorpay checkout
 * script is available and the backend returns an order) opens the checkout
 * UI, then verifies the payment server-side.
 *
 * Returns { verified: true } on success, { cancelled: true } when the user
 * dismisses checkout, or throws when the gateway is not configured.
 */
export const startRazorpayCheckout = async (planId, { prefill = {} } = {}) => {
  const { data: orderRes } = await api.post('/payments/create-order', {
    plan_id: planId,
    payment_for: 'subscription',
  });
  const order = orderRes?.data || orderRes;
  if (!order?.order_id) {
    throw new Error('Payment gateway is not configured. Please contact support.');
  }

  const scriptLoaded = await loadRazorpayScript();
  if (!scriptLoaded || !window.Razorpay) {
    throw new Error('Payment gateway could not be loaded. Please try again later.');
  }

  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({
      key: order.key_id,
      amount: order.amount,
      currency: order.currency || 'INR',
      name: 'JobCare',
      description: order.plan?.name || 'Subscription',
      order_id: order.order_id,
      prefill,
      theme: { color: '#13294B' },
      modal: {
        ondismiss: () => resolve({ cancelled: true }),
      },
      handler: async (response) => {
        try {
          const { data: verifyRes } = await api.post('/payments/verify', {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            plan_id: planId,
          });
          resolve({ verified: true, data: verifyRes });
        } catch (err) {
          reject(err);
        }
      },
    });
    rzp.open();
  });
};

export default {
  getPlans,
  getSubscriptions,
  getCurrentSubscription: getSubscriptions,
  subscribe,
  cancelSubscription,
  getPaymentHistory,
  getInvoices,
  startRazorpayCheckout,
};
