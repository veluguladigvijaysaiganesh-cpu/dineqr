import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  dbClient,
  Order,
  formatINR,
  formatRemainingTime,
  generateWhatsAppReceiptText,
  getWhatsAppShareUrl,
  generateHtmlInvoice,
  formatPaymentMethodLabel
} from 'shared';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  Clock,
  ChefHat,
  BellRing,
  Utensils,
  XCircle,
  AlertCircle,
  MapPin,
  ArrowLeft,
  RefreshCw,
  Sparkles,
  PhoneCall,
  Check,
  User,
  Phone,
  Mail,
  Receipt,
  MessageCircle,
  Printer,
  Copy,
  CreditCard,
  ExternalLink,
  X,
  ShieldCheck,
  Banknote,
  Building2,
  Zap,
  Lock
} from 'lucide-react';

export const OrderTrackingPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [remainingText, setRemainingText] = useState('Calculating...');
  const [waiterNotified, setWaiterNotified] = useState(false);

  // Digital Receipt & Invoice States
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [emailSending, setEmailSending] = useState(false);
  const [emailSentMessage, setEmailSentMessage] = useState<string | null>(null);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  // Post-Ordering Payment Settlement States
  const [selectedPayMethod, setSelectedPayMethod] = useState<'upi' | 'card' | 'netbanking' | 'cash'>('upi');
  const [isPayingNow, setIsPayingNow] = useState(false);
  const [paySuccessMsg, setPaySuccessMsg] = useState<string | null>(null);
  const [upiVpa, setUpiVpa] = useState('');
  const [demoCard, setDemoCard] = useState({ number: '', expiry: '', cvv: '' });
  const [bankChoice, setBankChoice] = useState('HDFC Bank');

  // Trigger celebratory confetti on initial mount
  useEffect(() => {
    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 }
      });
    } catch {}
  }, []);

  // Fetch initial order, subscribe to Realtime, and enable 3s polling fallback
  useEffect(() => {
    if (!orderId) return;

    let unsubscribe: (() => void) | null = null;

    async function loadOrder() {
      try {
        const data = await dbClient.getOrder(orderId);
        if (data) {
          setOrder(data);
          if (data.payment_method && data.payment_method !== 'pending') {
            setSelectedPayMethod(data.payment_method as any);
          }
        }
      } catch (err) {
        console.error('Failed to load order:', err);
      } finally {
        setLoading(false);
      }

      // Realtime subscription
      unsubscribe = dbClient.subscribeToOrder(orderId, (updatedOrder) => {
        setOrder(updatedOrder);
        if (['ready', 'served'].includes(updatedOrder.status)) {
          try {
            confetti({ particleCount: 100, spread: 70, origin: { y: 0.5 } });
          } catch {}
        }
      });
    }

    loadOrder();

    // Resilient 3-second polling fallback to ensure immediate sync
    const pollInterval = setInterval(async () => {
      try {
        const refreshed = await dbClient.getOrder(orderId);
        if (refreshed) {
          setOrder(prev => {
            if (!prev) return refreshed;
            if (
              prev.status !== refreshed.status ||
              prev.estimated_prep_time_minutes !== refreshed.estimated_prep_time_minutes ||
              prev.payment_status !== refreshed.payment_status
            ) {
              if (['ready', 'served'].includes(refreshed.status) && prev.status !== refreshed.status) {
                try {
                  confetti({ particleCount: 100, spread: 70, origin: { y: 0.5 } });
                } catch {}
              }
              return refreshed;
            }
            return prev;
          });
        }
      } catch {}
    }, 3000);

    return () => {
      if (unsubscribe) unsubscribe();
      clearInterval(pollInterval);
    };
  }, [orderId]);

  // Update remaining time timer
  useEffect(() => {
    if (!order) return;

    const updateTimer = () => {
      if (order.status === 'ready') {
        setRemainingText('Ready to serve now!');
      } else if (order.status === 'served') {
        setRemainingText('Order completed');
      } else if (['cancelled', 'rejected'].includes(order.status)) {
        setRemainingText('Order cancelled');
      } else {
        setRemainingText(formatRemainingTime(order.estimated_ready_at));
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 5000);
    return () => clearInterval(interval);
  }, [order]);

  const handleCallWaiter = async () => {
    if (order?.restaurant_id && order?.table?.table_number) {
      await dbClient.callWaiter(order.restaurant_id, order.table.table_number, 'Customer requested bill or table help');
    }
    setWaiterNotified(true);
    setTimeout(() => setWaiterNotified(false), 6000);
  };

  const handleResendEmail = async () => {
    if (!order?.customer_email) {
      alert('No customer email address on file for this order.');
      return;
    }
    setEmailSending(true);
    try {
      await dbClient.sendOrderReceipt(order.id, 'email', order.customer_email);
      setEmailSentMessage(`Invoice sent to ${order.customer_email}!`);
      setTimeout(() => setEmailSentMessage(null), 4000);
    } catch {
      alert('Could not dispatch receipt. Please verify network connection.');
    } finally {
      setEmailSending(false);
    }
  };

  const handleCopyWhatsAppText = () => {
    if (!order) return;
    const text = generateWhatsAppReceiptText(order, window.location.origin);
    navigator.clipboard.writeText(text);
    setCopiedWhatsApp(true);
    setTimeout(() => setCopiedWhatsApp(false), 2500);
  };

  const maskPhone = (phone?: string) => {
    if (!phone) return '';
    const clean = phone.replace(/[^\d]/g, '');
    if (clean.length >= 10) {
      return clean.slice(0, 2) + '••••••' + clean.slice(-2);
    }
    return phone;
  };

  const maskEmail = (email?: string) => {
    if (!email) return '';
    const parts = email.split('@');
    if (parts.length === 2) {
      const name = parts[0];
      const maskedName = name.length > 2 ? name[0] + '•••' + name[name.length - 1] : name[0] + '••';
      return `${maskedName}@${parts[1]}`;
    }
    return email;
  };

  const handleSettlePayment = async () => {
    if (!order) return;
    setIsPayingNow(true);
    try {
      await new Promise(r => setTimeout(r, 700)); // simulated instant processing
      const isOnline = selectedPayMethod !== 'cash';
      const txnId = isOnline
        ? `${selectedPayMethod.toUpperCase()}-TXN-${Date.now().toString(36).toUpperCase()}`
        : `COUNTER-${Date.now().toString(36).toUpperCase().slice(-6)}`;

      const updated = await dbClient.updateOrderPayment(order.id, {
        payment_method: selectedPayMethod,
        payment_status: (isOnline ? 'paid' : 'pending') as any,
        payment_transaction_id: txnId
      });

      setOrder(updated);
      setPaySuccessMsg(
        isOnline
          ? `Payment of ${formatINR(order.total_amount)} received successfully! ✅`
          : 'Payment recorded! Please pay at the counter or to your server after your meal.'
      );
      try {
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.5 } });
      } catch {}
      setTimeout(() => setPaySuccessMsg(null), 6000);
    } catch (err: any) {
      alert('Could not update payment status. Please try again.');
    } finally {
      setIsPayingNow(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-stone-600">Connecting to Live Kitchen Feed...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6 text-center">
        <div className="space-y-4 max-w-sm">
          <XCircle className="w-12 h-12 text-red-500 mx-auto" />
          <h2 className="text-lg font-bold text-stone-900">Order Not Found</h2>
          <p className="text-xs text-stone-500">
            We couldn't locate this order tracking ID. Please check the link or ask your server.
          </p>
          <Link
            to="/"
            className="inline-block px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-bold"
          >
            Go to Home
          </Link>
        </div>
      </div>
    );
  }

  // 5 Status Steps definition
  const steps = [
    { key: 'placed', label: 'Order Placed', icon: Clock, desc: 'Received by kitchen' },
    { key: 'accepted', label: 'Accepted', icon: CheckCircle2, desc: 'Confirmed by kitchen' },
    { key: 'preparing', label: 'Preparing', icon: ChefHat, desc: 'Cooking at station' },
    { key: 'ready', label: 'Ready to Serve', icon: BellRing, desc: 'Plated & on the way' },
    { key: 'served', label: 'Served', icon: Utensils, desc: 'Enjoy your meal!' }
  ];

  const getStepIndex = (status: string) => {
    switch (status) {
      case 'placed': return 0;
      case 'accepted': return 1;
      case 'preparing': return 2;
      case 'ready': return 3;
      case 'served': return 4;
      default: return 0;
    }
  };

  const currentStepIndex = getStepIndex(order.status);
  const isTerminated = ['rejected', 'cancelled'].includes(order.status);

  return (
    <div className="min-h-screen bg-stone-100 pb-16">
      {/* Top Navbar */}
      <div className="bg-white border-b border-stone-200 px-4 py-3 flex items-center justify-between sticky top-0 z-20 shadow-xs">
        <Link
          to={`/menu/${order.restaurant?.slug || 'royal-spice'}?table=${order.table?.qr_code_token || ''}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Menu</span>
        </Link>

        <div className="text-center">
          <span className="text-[10px] font-black uppercase tracking-wider text-orange-600 block">
            LIVE ORDER TRACKING
          </span>
          <h2 className="text-sm font-extrabold text-stone-900">
            {order.order_number}
          </h2>
        </div>

        <button
          onClick={handleCallWaiter}
          className="text-xs font-bold text-orange-600 bg-orange-50 px-2.5 py-1 rounded-full border border-orange-200 hover:bg-orange-100 transition"
        >
          Call Waiter
        </button>
      </div>

      {waiterNotified && (
        <div className="bg-emerald-600 text-white text-xs px-4 py-2.5 text-center font-bold animate-fadeIn">
          🔔 Staff notified for {order.table?.table_number || 'your table'}! A waiter is coming right over.
        </div>
      )}

      <div className="max-w-md mx-auto p-4 space-y-4">
        {/* Realtime Live Indicator Banner */}
        <div className="flex items-center justify-between bg-stone-900 text-white px-4 py-2.5 rounded-2xl text-xs shadow-md">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="font-bold">Live Kitchen Sync Active</span>
          </div>

          <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            Realtime
          </span>
        </div>

        {/* Order Hero Card */}
        <div className="bg-white rounded-3xl p-5 border border-stone-200 shadow-sm space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                {order.restaurant?.name || 'Restaurant'}
              </span>
              <h1 className="text-2xl font-black text-stone-900 mt-0.5">
                {order.order_number}
              </h1>
              <p className="text-xs text-stone-500 mt-0.5 flex items-center gap-1">
                <span>Table:</span>
                <strong className="text-orange-600 font-bold bg-orange-50 px-2 py-0.5 rounded-md">
                  {order.table?.table_number || 'Table'}
                </strong>
                {order.customer_name && <span>• {order.customer_name}</span>}
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs font-bold text-stone-400 block">Total Bill</span>
              <span className="text-lg font-black text-stone-900">
                {formatINR(order.total_amount)}
              </span>
            </div>
          </div>

          {/* Masked Customer Privacy & Payment Status Badge */}
          <div className="pt-2.5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-stone-600">
              <User className="w-3.5 h-3.5 text-stone-400" />
              <span className="font-bold text-stone-800">{order.customer_name || 'Guest'}</span>
              {order.customer_phone && (
                <span className="text-stone-400 font-medium">({maskPhone(order.customer_phone)})</span>
              )}
              {order.customer_email && (
                <span className="text-stone-400 font-medium hidden sm:inline">• {maskEmail(order.customer_email)}</span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${
                order.payment_status === 'paid'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                  : 'bg-amber-50 text-amber-700 border border-amber-300'
              }`}>
                {order.payment_status === 'paid' ? 'Paid Online ✅' : 'Payment Pending'}
                <span>• {formatPaymentMethodLabel(order.payment_method)}</span>
              </span>
            </div>
          </div>

          {/* DYNAMIC STATUS BANNERS - Tailored to exact status! */}
          
          {/* 1. READY TO SERVE BANNER */}
          {order.status === 'ready' && (
            <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 rounded-2xl p-4 text-white shadow-lg animate-scaleUp">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center flex-shrink-0 animate-bounce">
                  <BellRing className="w-6 h-6 text-amber-300" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-purple-200 block">
                    STATUS: READY TO SERVE
                  </span>
                  <h3 className="text-lg font-black leading-tight">
                    Your Food is Ready! 🍽️
                  </h3>
                  <p className="text-xs text-purple-100 mt-0.5">
                    Your dishes are freshly cooked and plated. Waitstaff is bringing them to {order.table?.table_number || 'your table'} right now!
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 2. SERVED BANNER */}
          {order.status === 'served' && (
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-4 text-white shadow-lg animate-scaleUp">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center flex-shrink-0">
                  <Utensils className="w-6 h-6 text-white" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-200 block">
                    STATUS: SERVED
                  </span>
                  <h3 className="text-lg font-black leading-tight">
                    Order Served! Enjoy Your Meal 🎉
                  </h3>
                  <p className="text-xs text-emerald-100 mt-0.5">
                    Hope you enjoy your dining experience at {order.restaurant?.name || 'our restaurant'}!
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 3. PREPARING OR IN-PROGRESS BANNER */}
          {['placed', 'accepted', 'preparing'].includes(order.status) && (
            <div className="bg-gradient-to-r from-orange-500 to-amber-500 rounded-2xl p-4 text-white shadow-md relative overflow-hidden">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-orange-100 font-bold flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {order.status === 'preparing' ? 'Cooking in Kitchen' : 'Order Received by Kitchen'}
                  </span>
                  <div className="text-xl sm:text-2xl font-extrabold mt-0.5">
                    {remainingText}
                  </div>
                </div>

                <div className="text-right bg-white/20 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/20">
                  <span className="text-[10px] block uppercase text-orange-100 font-bold">Prep Window</span>
                  <span className="text-xs font-black">
                    ~{order.estimated_prep_time_minutes} Mins
                  </span>
                </div>
              </div>

              <div className="mt-2.5 text-[10px] text-orange-100/90 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-200" />
                <span>Estimated cooking time dynamically calculated based on live kitchen workload.</span>
              </div>
            </div>
          )}

          {/* Terminated State (Cancelled or Rejected) */}
          {isTerminated && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-red-900 space-y-1">
              <div className="flex items-center gap-2 font-bold text-sm">
                <XCircle className="w-5 h-5 text-red-600" />
                <span>Order {order.status === 'rejected' ? 'Rejected' : 'Cancelled'}</span>
              </div>
              <p className="text-xs text-red-700">
                {order.rejection_reason || 'Please consult the restaurant staff for more information.'}
              </p>
            </div>
          )}

          {/* 5-Step Order Progress Tracker */}
          {!isTerminated && (
            <div className="pt-2">
              <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-4">
                Live Order Progress
              </h4>

              <div className="space-y-4 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-stone-200">
                {steps.map((step, idx) => {
                  const Icon = step.icon;
                  const isPassed = currentStepIndex > idx;
                  const isCurrent = currentStepIndex === idx;

                  return (
                    <div key={step.key} className="flex items-center gap-3 relative z-10">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                          isCurrent
                            ? 'bg-orange-600 text-white ring-4 ring-orange-100 shadow-md scale-110'
                            : isPassed
                            ? 'bg-emerald-600 text-white'
                            : 'bg-stone-100 text-stone-400 border border-stone-300'
                        }`}
                      >
                        {isPassed ? <Check className="w-4 h-4 text-white" /> : <Icon className="w-4 h-4" />}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className={`text-xs font-bold ${
                            isCurrent ? 'text-orange-600 font-extrabold' : isPassed ? 'text-stone-900' : 'text-stone-400'
                          }`}>
                            {step.label}
                          </p>
                          {isCurrent && (
                            <span className="text-[10px] font-extrabold uppercase bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full animate-pulse">
                              Active Step
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-stone-500">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ---------------------------------------------------- */}
        {/* POST-ORDERING PAYMENT METHOD SELECTION CARD          */}
        {/* Allows diner to pay anytime during or after cooking! */}
        {/* ---------------------------------------------------- */}
        <div className="bg-white rounded-3xl p-5 border border-stone-200 shadow-sm space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-2xl flex items-center justify-center font-bold ${
                order.payment_status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-600'
              }`}>
                {order.payment_status === 'paid' ? <CheckCircle2 className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-xs font-black text-stone-900 uppercase tracking-wide">
                  {order.payment_status === 'paid' ? 'Bill Settled Online' : 'Choose Payment Method'}
                </h3>
                <p className="text-[10px] text-stone-400">
                  {order.payment_status === 'paid'
                    ? 'Payment verified & digitally acknowledged'
                    : 'Order is cooking! Choose how you would like to settle'}
                </p>
              </div>
            </div>

            <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full ${
              order.payment_status === 'paid'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}>
              {order.payment_status === 'paid' ? 'Paid ✓' : 'Pay Now'}
            </span>
          </div>

          {paySuccessMsg && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-3.5 py-2.5 rounded-2xl text-xs font-bold animate-fadeIn flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{paySuccessMsg}</span>
            </div>
          )}

          {order.payment_status === 'paid' ? (
            /* Already Paid State */
            <div className="bg-emerald-50/50 border border-emerald-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-stone-600">Settled Via</span>
                <span className="font-extrabold text-stone-900">{formatPaymentMethodLabel(order.payment_method)}</span>
              </div>
              {order.payment_transaction_id && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-600">Transaction ID</span>
                  <span className="font-mono text-[11px] font-bold text-stone-800 bg-white px-2 py-0.5 rounded border border-emerald-200">
                    {order.payment_transaction_id}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-xs pt-2 border-t border-emerald-100">
                <span className="text-stone-600">Amount Paid</span>
                <span className="font-black text-emerald-700 text-sm">{formatINR(order.total_amount)}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-700 pt-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Payment recorded in restaurant ledger. No further action needed.</span>
              </div>
            </div>
          ) : (
            /* Choose Payment Method (Post-Ordering) Options */
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-xs">
                {/* 1. UPI */}
                <button
                  type="button"
                  onClick={() => setSelectedPayMethod('upi')}
                  className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 transition ${
                    selectedPayMethod === 'upi'
                      ? 'border-orange-500 bg-orange-50/40 text-stone-900 shadow-xs'
                      : 'border-stone-200 bg-white hover:border-stone-300 text-stone-600'
                  }`}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    selectedPayMethod === 'upi' ? 'bg-orange-500 text-white' : 'bg-stone-100 text-stone-600'
                  }`}>
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="block font-black text-xs leading-tight">Instant UPI</span>
                    <span className="text-[10px] text-stone-400 block mt-0.5">GPay, PhonePe, Paytm</span>
                  </div>
                </button>

                {/* 2. Card */}
                <button
                  type="button"
                  onClick={() => setSelectedPayMethod('card')}
                  className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 transition ${
                    selectedPayMethod === 'card'
                      ? 'border-orange-500 bg-orange-50/40 text-stone-900 shadow-xs'
                      : 'border-stone-200 bg-white hover:border-stone-300 text-stone-600'
                  }`}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    selectedPayMethod === 'card' ? 'bg-orange-500 text-white' : 'bg-stone-100 text-stone-600'
                  }`}>
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="block font-black text-xs leading-tight">Debit / Credit</span>
                    <span className="text-[10px] text-stone-400 block mt-0.5">Visa, Mastercard, RuPay</span>
                  </div>
                </button>

                {/* 3. Net Banking */}
                <button
                  type="button"
                  onClick={() => setSelectedPayMethod('netbanking')}
                  className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 transition ${
                    selectedPayMethod === 'netbanking'
                      ? 'border-orange-500 bg-orange-50/40 text-stone-900 shadow-xs'
                      : 'border-stone-200 bg-white hover:border-stone-300 text-stone-600'
                  }`}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    selectedPayMethod === 'netbanking' ? 'bg-orange-500 text-white' : 'bg-stone-100 text-stone-600'
                  }`}>
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="block font-black text-xs leading-tight">Net Banking</span>
                    <span className="text-[10px] text-stone-400 block mt-0.5">All major Indian banks</span>
                  </div>
                </button>

                {/* 4. Pay at Counter */}
                <button
                  type="button"
                  onClick={() => setSelectedPayMethod('cash')}
                  className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 transition ${
                    selectedPayMethod === 'cash'
                      ? 'border-orange-500 bg-orange-50/40 text-stone-900 shadow-xs'
                      : 'border-stone-200 bg-white hover:border-stone-300 text-stone-600'
                  }`}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    selectedPayMethod === 'cash' ? 'bg-orange-500 text-white' : 'bg-stone-100 text-stone-600'
                  }`}>
                    <Banknote className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="block font-black text-xs leading-tight">Pay at Counter</span>
                    <span className="text-[10px] text-stone-400 block mt-0.5">Cash / Card with server</span>
                  </div>
                </button>
              </div>

              {/* Method-Specific Inputs */}
              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3.5 space-y-2.5">
                {selectedPayMethod === 'upi' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-stone-700">UPI ID / VPA</label>
                      <button
                        type="button"
                        onClick={() => setUpiVpa('customer@okhdfcbank')}
                        className="text-[10px] font-bold text-orange-600 hover:underline"
                      >
                        Auto-fill Demo UPI
                      </button>
                    </div>
                    <input
                      type="text"
                      value={upiVpa}
                      onChange={(e) => setUpiVpa(e.target.value)}
                      placeholder="e.g. yourname@okhdfcbank or 9820011223@upi"
                      className="w-full text-xs px-3 py-2 rounded-xl border border-stone-200 bg-white focus:outline-none focus:border-orange-500"
                    />
                    <p className="text-[10px] text-stone-400">
                      ⚡ Works with Google Pay, PhonePe, Paytm, BHIM or any UPI application.
                    </p>
                  </div>
                )}

                {selectedPayMethod === 'card' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-stone-700">Card Details</label>
                      <button
                        type="button"
                        onClick={() => setDemoCard({ number: '4532 •••• •••• 8821', expiry: '09/28', cvv: '•••' })}
                        className="text-[10px] font-bold text-orange-600 hover:underline"
                      >
                        Auto-fill Demo Card
                      </button>
                    </div>
                    <input
                      type="text"
                      value={demoCard.number}
                      onChange={(e) => setDemoCard(prev => ({ ...prev, number: e.target.value }))}
                      placeholder="Card Number (16 Digits)"
                      className="w-full text-xs px-3 py-2 rounded-xl border border-stone-200 bg-white focus:outline-none focus:border-orange-500"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={demoCard.expiry}
                        onChange={(e) => setDemoCard(prev => ({ ...prev, expiry: e.target.value }))}
                        placeholder="MM / YY"
                        className="w-full text-xs px-3 py-2 rounded-xl border border-stone-200 bg-white focus:outline-none focus:border-orange-500"
                      />
                      <input
                        type="password"
                        maxLength={4}
                        value={demoCard.cvv}
                        onChange={(e) => setDemoCard(prev => ({ ...prev, cvv: e.target.value }))}
                        placeholder="CVV"
                        className="w-full text-xs px-3 py-2 rounded-xl border border-stone-200 bg-white focus:outline-none focus:border-orange-500"
                      />
                    </div>
                  </div>
                )}

                {selectedPayMethod === 'netbanking' && (
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold text-stone-700">Select Bank</label>
                    <select
                      value={bankChoice}
                      onChange={(e) => setBankChoice(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-stone-200 bg-white focus:outline-none focus:border-orange-500"
                    >
                      <option value="HDFC Bank">HDFC Bank</option>
                      <option value="State Bank of India">State Bank of India (SBI)</option>
                      <option value="ICICI Bank">ICICI Bank</option>
                      <option value="Axis Bank">Axis Bank</option>
                      <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                      <option value="Punjab National Bank">Punjab National Bank</option>
                    </select>
                  </div>
                )}

                {selectedPayMethod === 'cash' && (
                  <div className="text-xs text-stone-600 space-y-1">
                    <p className="font-bold text-stone-800">💵 Pay at Counter or Table</p>
                    <p className="text-[11px] text-stone-500">
                      You can settle in cash or card directly with your server after your meal. Your food is already being cooked.
                    </p>
                  </div>
                )}
              </div>

              {/* Settle Payment CTA */}
              <button
                type="button"
                onClick={handleSettlePayment}
                disabled={isPayingNow}
                className="w-full py-3 px-4 bg-orange-600 hover:bg-orange-700 active:scale-98 text-white rounded-2xl text-xs font-black shadow-md shadow-orange-600/20 flex items-center justify-center gap-2 transition"
              >
                {isPayingNow ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Processing Secure Settlement...</span>
                  </>
                ) : selectedPayMethod === 'cash' ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Confirm Pay at Counter ({formatINR(order.total_amount)})</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Pay {formatINR(order.total_amount)} via {formatPaymentMethodLabel(selectedPayMethod)}</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[10px] text-stone-400 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>256-Bit SSL Encrypted. Digital invoice automatically dispatched.</span>
              </div>
            </div>
          )}
        </div>

        {/* Ordered Food Items Breakdown */}
        <div className="bg-white rounded-3xl p-5 border border-stone-200 shadow-sm space-y-3">
          <h3 className="text-xs font-bold text-stone-400 uppercase tracking-wider">
            Ordered Items ({order.items?.length || 0})
          </h3>

          <div className="divide-y divide-stone-100 text-xs">
            {order.items?.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 font-bold text-stone-900">
                    <span>{item.quantity} ×</span>
                    <span>{item.item_name}</span>
                  </div>
                  {item.special_instructions && (
                    <p className="text-[11px] text-orange-600 italic">
                      "{item.special_instructions}"
                    </p>
                  )}
                </div>

                <span className="font-bold text-stone-800">
                  {formatINR(item.subtotal)}
                </span>
              </div>
            ))}
          </div>

          {/* Subtotal & Taxes Breakdown */}
          <div className="pt-2 border-t border-stone-100 space-y-1.5 text-xs text-stone-500">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatINR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>GST</span>
              <span>{formatINR(order.tax_amount)}</span>
            </div>
            {order.service_charge > 0 && (
              <div className="flex justify-between">
                <span>Service Charge</span>
                <span>{formatINR(order.service_charge)}</span>
              </div>
            )}
            <div className="pt-1.5 border-t border-stone-200 flex justify-between font-black text-stone-900 text-sm">
              <span>Grand Total</span>
              <span className="text-orange-600">{formatINR(order.total_amount)}</span>
            </div>
          </div>
        </div>

        {/* DIGITAL RECEIPT, AUTOMATIC EMAIL & WHATSAPP CARD */}
        <div className="bg-white rounded-3xl p-5 border border-stone-200 shadow-sm space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-black text-stone-900 uppercase tracking-wide">
                  Order Bill & Receipts
                </h3>
                <p className="text-[10px] text-stone-400">
                  Instant receipt via WhatsApp, Email & Tax Invoice
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              Automated
            </span>
          </div>

          {/* Automatic Email Notification Banner */}
          {order.customer_email && (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3 flex items-center gap-2.5 text-xs text-emerald-900">
              <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
                <Mail className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <span className="font-extrabold block text-[11px] leading-tight">
                  Receipt Emailed Automatically ✓
                </span>
                <span className="text-[10px] text-emerald-700 block truncate">
                  Sent to {maskEmail(order.customer_email)} upon order confirmation.
                </span>
              </div>
            </div>
          )}

          {/* Quick Action Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* WhatsApp Receipt Button */}
            <a
              href={getWhatsAppShareUrl(order.customer_phone, order, window.location.origin)}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-3 shadow-md shadow-emerald-600/20 transition active:scale-98"
            >
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                <MessageCircle className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0 text-left">
                <span className="block text-xs font-black leading-tight">
                  WhatsApp Receipt
                </span>
                <span className="text-[10px] text-emerald-100 truncate block">
                  {order.customer_phone ? `Share with ${maskPhone(order.customer_phone)}` : 'Open in WhatsApp'}
                </span>
              </div>
            </a>

            {/* Email Receipt Resend */}
            <button
              onClick={handleResendEmail}
              disabled={emailSending}
              className="p-3 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white flex items-center gap-3 shadow-md transition active:scale-98 text-left"
            >
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                {emailSending ? (
                  <RefreshCw className="w-4 h-4 text-white animate-spin" />
                ) : (
                  <Mail className="w-4 h-4 text-white" />
                )}
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-black leading-tight">
                  {emailSentMessage ? 'Invoice Sent! ✓' : 'Resend Email'}
                </span>
                <span className="text-[10px] text-stone-300 truncate block">
                  {order.customer_email ? maskEmail(order.customer_email) : 'Enter customer email'}
                </span>
              </div>
            </button>
          </div>

          {/* Additional Receipt Utilities: Copy Text & Print Bill */}
          <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
            <button
              onClick={handleCopyWhatsAppText}
              className="flex-1 py-2 px-3 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-xl text-xs font-bold text-stone-700 flex items-center justify-center gap-1.5 transition"
            >
              {copiedWhatsApp ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedWhatsApp ? 'Receipt Copied!' : 'Copy Bill Text'}</span>
            </button>

            <button
              onClick={() => setIsReceiptModalOpen(true)}
              className="flex-1 py-2 px-3 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-xl text-xs font-bold text-stone-700 flex items-center justify-center gap-1.5 transition"
            >
              <Printer className="w-3.5 h-3.5 text-stone-600" />
              <span>View & Print Bill</span>
            </button>
          </div>
        </div>

        {/* Printable Thermal Bill Modal */}
        {isReceiptModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto animate-scaleUp">
              <div className="flex items-center justify-between border-b pb-2.5">
                <div>
                  <h3 className="font-black text-sm text-stone-900 uppercase">Restaurant Tax Bill</h3>
                  <p className="text-[11px] text-stone-500">Order #{order.order_number}</p>
                </div>
                <button
                  onClick={() => setIsReceiptModalOpen(false)}
                  className="w-7 h-7 rounded-full bg-stone-100 flex items-center justify-center text-stone-500 hover:bg-stone-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Bill Paper Preview */}
              <div
                id="printable-bill"
                className="bg-stone-50 border-2 border-dashed border-stone-300 rounded-2xl p-4 text-xs font-mono text-stone-800 space-y-3"
              >
                <div className="text-center pb-2 border-b border-stone-300 space-y-0.5 font-sans">
                  <h4 className="font-black text-base text-stone-900">{order.restaurant?.name}</h4>
                  <p className="text-[10px] text-stone-500">{order.restaurant?.address}</p>
                  <p className="text-[10px] text-stone-500">GSTIN: 27AABCR1234F1Z9</p>
                </div>

                <div className="text-[11px] space-y-0.5">
                  <div className="flex justify-between">
                    <span>Order: #{order.order_number}</span>
                    <span>Table: {order.table?.table_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Customer: {order.customer_name || 'Guest'}</span>
                    <span>{new Date(order.placed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pay: {formatPaymentMethodLabel(order.payment_method)}</span>
                    <span className="font-bold">{order.payment_status === 'paid' ? '[PAID]' : '[PENDING]'}</span>
                  </div>
                </div>

                <div className="border-t border-dashed border-stone-300 pt-2 space-y-1">
                  {order.items?.map(item => (
                    <div key={item.id} className="flex justify-between text-[11px]">
                      <span className="truncate pr-2">{item.quantity}x {item.item_name}</span>
                      <span className="flex-shrink-0">{formatINR(item.subtotal)}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-stone-300 pt-2 space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatINR(order.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST (5%)</span>
                    <span>{formatINR(order.tax_amount)}</span>
                  </div>
                  {order.service_charge > 0 && (
                    <div className="flex justify-between">
                      <span>Service Charge</span>
                      <span>{formatINR(order.service_charge)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-black text-xs pt-1 border-t border-stone-300 text-stone-900 font-sans">
                    <span>Total Amount</span>
                    <span>{formatINR(order.total_amount)}</span>
                  </div>
                </div>

                <div className="text-center text-[10px] text-stone-400 pt-2 border-t border-dashed border-stone-300 font-sans">
                  Thank you for dining with us! ✨
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => {
                    const printWindow = window.open('', '_blank');
                    if (printWindow) {
                      printWindow.document.write(generateHtmlInvoice(order));
                      printWindow.document.close();
                      printWindow.focus();
                      printWindow.print();
                    } else {
                      window.print();
                    }
                  }}
                  className="py-2.5 px-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Bill</span>
                </button>

                <button
                  onClick={() => setIsReceiptModalOpen(false)}
                  className="py-2.5 px-3 border border-stone-200 hover:bg-stone-50 text-stone-700 rounded-xl text-xs font-bold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-2 space-y-2">
          <Link
            to={`/menu/${order.restaurant?.slug || 'royal-spice'}?table=${order.table?.qr_code_token || ''}`}
            className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white rounded-2xl text-xs font-bold text-center block shadow transition"
          >
            Order More Food
          </Link>

          <p className="text-center text-[11px] text-stone-400">
            Bookmark or keep this tab open to monitor preparation status in real time.
          </p>
        </div>
      </div>
    </div>
  );
};
