import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  Lock,
  Printer,
  ShieldCheck,
  Smartphone,
  Tag,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp, type BillingReceipt } from '../context/AppContext';
import { formatFriendlyError } from '../lib/firebase';
import { TECH_PLANS } from './PricingPage';
import type { SubscriptionPlan } from '../types';

type PaymentMethod = 'card' | 'upi' | 'paypal';

const PROMO_CODES: Record<string, { label: string; percent: number }> = {
  TECH25: { label: '25% off tech.com launch discount', percent: 25 },
  STUDENT50: { label: '50% off Student scholarship promo', percent: 50 },
  DATACAMP: { label: '20% off welcome discount', percent: 20 },
};

const COUNTRIES = [
  'United States',
  'India',
  'United Kingdom',
  'Canada',
  'Germany',
  'Australia',
  'Singapore',
  'Netherlands',
  'Other',
];

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
}

function detectCardBrand(num: string): string {
  const d = num.replace(/\D/g, '');
  if (d.startsWith('4')) return 'VISA';
  if (/^5[1-5]/.test(d) || /^2[2-7]/.test(d)) return 'MASTERCARD';
  if (/^3[47]/.test(d)) return 'AMEX';
  return 'CARD';
}

export function CheckoutPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, profile, updateProfile, recordBillingReceipt, showToast } = useApp();

  const initialPlanParam = searchParams.get('plan') as SubscriptionPlan | null;
  const validPaidPlans: SubscriptionPlan[] = ['pro', 'student', 'team'];
  const [selectedPlanId, setSelectedPlanId] = useState<SubscriptionPlan>(
    initialPlanParam && validPaidPlans.includes(initialPlanParam) ? initialPlanParam : 'pro'
  );
  const [billing, setBilling] = useState<'yearly' | 'monthly'>(
    searchParams.get('billing') === 'monthly' ? 'monthly' : 'yearly'
  );
  const [seats, setSeats] = useState<number>(() => {
    const parsed = Number(searchParams.get('seats') || 5);
    return Number.isFinite(parsed) ? Math.max(2, Math.min(100, Math.round(parsed))) : 5;
  });

  // Payment fields
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [cardholderName, setCardholderName] = useState(profile?.displayName || '');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [upiId, setUpiId] = useState('');
  const [paypalEmail, setPaypalEmail] = useState(profile?.email || '');
  const [country, setCountry] = useState('United States');
  const [postalCode, setPostalCode] = useState('');

  // Promo code
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState('');

  // Submission & confirmation
  const [submitting, setSubmitting] = useState(false);
  const [completedReceipt, setCompletedReceipt] = useState<BillingReceipt | null>(null);

  const plan = TECH_PLANS[selectedPlanId];
  const effectiveSeats = selectedPlanId === 'team' ? seats : 1;

  const pricing = useMemo(() => {
    const monthlyUnit = plan.monthlyPrice;
    const billedUnit = billing === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
    const months = billing === 'yearly' ? 12 : 1;

    const fullPrice = monthlyUnit * months * effectiveSeats;
    const subtotal = billedUnit * months * effectiveSeats;
    const annualSavings = Math.max(0, fullPrice - subtotal);

    const promoPct = appliedPromo ? PROMO_CODES[appliedPromo]?.percent ?? 0 : 0;
    const promoDiscount = Math.round(subtotal * (promoPct / 100) * 100) / 100;
    const total = Math.max(0, Math.round((subtotal - promoDiscount) * 100) / 100);

    return {
      billedUnit,
      months,
      subtotal,
      annualSavings,
      promoPct,
      promoDiscount,
      total,
    };
  }, [plan, billing, effectiveSeats, appliedPromo]);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoError('Enter a promo code first (e.g. TECH25).');
      return;
    }
    if (!PROMO_CODES[code]) {
      setPromoError('Invalid promo code. Try TECH25, STUDENT50, or DATACAMP.');
      return;
    }
    setAppliedPromo(code);
    setPromoError('');
    showToast(`Promo code ${code} applied (${PROMO_CODES[code].percent}% off).`, 'success');
  };

  const handleCompletePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      const returnUrl = `/checkout?plan=${selectedPlanId}&billing=${billing}${
        selectedPlanId === 'team' ? `&seats=${seats}` : ''
      }`;
      navigate(`/login?redirect=${encodeURIComponent(returnUrl)}`);
      return;
    }

    // Validate selected payment method inputs cleanly
    if (paymentMethod === 'card') {
      const cleanDigits = cardNumber.replace(/\D/g, '');
      if (!cardholderName.trim()) {
        showToast('Please enter the cardholder name.', 'error');
        return;
      }
      if (cleanDigits.length < 12) {
        showToast('Please enter a valid 16-digit card number (sandbox test card works).', 'error');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) {
        showToast('Please enter card expiration in MM/YY format.', 'error');
        return;
      }
      if (cardCvc.replace(/\D/g, '').length < 3) {
        showToast('Please enter a 3- or 4-digit security code.', 'error');
        return;
      }
    } else if (paymentMethod === 'upi') {
      if (!upiId.trim() || !upiId.includes('@')) {
        showToast('Please enter a valid UPI ID (e.g. name@upi).', 'error');
        return;
      }
    } else if (paymentMethod === 'paypal') {
      if (!paypalEmail.trim() || !paypalEmail.includes('@')) {
        showToast('Please enter your PayPal email address.', 'error');
        return;
      }
    }

    setSubmitting(true);
    try {
      await updateProfile({ plan: selectedPlanId });

      const cleanDigits = cardNumber.replace(/\D/g, '');
      const methodLabel =
        paymentMethod === 'card'
          ? `${detectCardBrand(cardNumber)} ending in ${cleanDigits.slice(-4) || '4242'}`
          : paymentMethod === 'upi'
          ? `UPI (${upiId.trim()})`
          : `PayPal (${paypalEmail.trim()})`;

      const receipt: BillingReceipt = {
        id: `TECH-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
        planId: selectedPlanId,
        planName: `tech.com ${plan.name}`,
        billingCycle: billing,
        seats: effectiveSeats,
        subtotal: pricing.subtotal,
        discount: pricing.promoDiscount,
        tax: 0,
        total: pricing.total,
        promoCode: appliedPromo || undefined,
        paymentMethod: methodLabel,
        paidAt: new Date().toISOString(),
      };

      recordBillingReceipt(receipt);
      setCompletedReceipt(receipt);
      showToast(`Welcome to tech.com ${plan.name}! Your plan is now active.`, 'success');
    } catch (err) {
      showToast(formatFriendlyError(err, 'Unable to activate your subscription right now.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Order Confirmation & Printable Receipt View
  if (completedReceipt) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#FAFAFA] dark:bg-[#050505] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-lg">
          <div className="bg-gradient-to-br from-[#8B0D1A] via-[#991B1B] to-[#0A0A0A] text-white p-8 text-center">
            <div className="w-14 h-14 rounded-full bg-white text-[#B91C1C] flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/80">
              Subscription Active · tech.com
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-white">
              Order Confirmed!
            </h1>
            <p className="mt-2 text-sm text-white/85">
              Your account has been upgraded to <strong>{completedReceipt.planName}</strong>.
            </p>
          </div>

          <div className="p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-neutral-200 dark:border-neutral-800 text-xs">
              <div>
                <div className="text-neutral-500">Invoice Number</div>
                <div className="font-mono font-bold text-black dark:text-white mt-0.5">
                  {completedReceipt.id}
                </div>
              </div>
              <div className="text-right">
                <div className="text-neutral-500">Date</div>
                <div className="font-mono text-black dark:text-white mt-0.5">
                  {new Date(completedReceipt.paidAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-600 dark:text-neutral-400">Plan</span>
                <span className="font-semibold text-black dark:text-white">
                  {completedReceipt.planName} (
                  {completedReceipt.billingCycle === 'yearly' ? 'Annual' : 'Monthly'})
                </span>
              </div>
              {completedReceipt.seats > 1 && (
                <div className="flex justify-between">
                  <span className="text-neutral-600 dark:text-neutral-400">Seats</span>
                  <span className="font-mono tabular-nums font-semibold text-black dark:text-white">
                    {completedReceipt.seats} team seats
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-neutral-600 dark:text-neutral-400">Payment Method</span>
                <span className="font-medium text-black dark:text-white">
                  {completedReceipt.paymentMethod}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600 dark:text-neutral-400">Subtotal</span>
                <span className="font-mono tabular-nums text-black dark:text-white">
                  ${completedReceipt.subtotal.toFixed(2)}
                </span>
              </div>
              {completedReceipt.discount > 0 && (
                <div className="flex justify-between text-[#991B1B] dark:text-[#F87171]">
                  <span>Promo ({completedReceipt.promoCode})</span>
                  <span className="font-mono tabular-nums font-semibold">
                    -${completedReceipt.discount.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex justify-between text-base font-bold">
                <span className="text-black dark:text-white">Total Paid</span>
                <span className="font-mono tabular-nums text-[#991B1B] dark:text-[#F87171]">
                  ${completedReceipt.total.toFixed(2)} USD
                </span>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-black dark:text-white hover:border-[#B91C1C]"
              >
                <Printer className="w-4 h-4" />
                Print Receipt
              </button>
              <div className="flex items-center gap-3">
                <Link
                  to="/settings"
                  className="px-4 py-2.5 rounded-lg text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white"
                >
                  Billing History
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] text-xs font-semibold"
                >
                  Open tech.com Learn Hub
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAFAFA] dark:bg-[#050505] text-black dark:text-white py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Top Back Link */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/pricing"
            className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:text-[#991B1B] dark:hover:text-[#F87171]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to tech.com Plans
          </Link>
          <div className="inline-flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-400">
            <Lock className="w-3.5 h-3.5 text-[#B91C1C]" />
            256-bit Encrypted Sandbox Checkout (No Real Card Charged)
          </div>
        </div>

        {/* Two-Column Checkout Grid */}
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: Plan Selector + Payment Form */}
          <form onSubmit={handleCompletePurchase} className="lg:col-span-7 space-y-6">
            {/* 1. Plan & Billing Cycle Card */}
            <div className="bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h1 className="font-display text-xl font-bold text-black dark:text-white">
                  1. Plan & Billing Cycle
                </h1>
                <span className="text-xs font-mono text-neutral-500">tech.com</span>
              </div>

              {/* Plan Switch Pills */}
              <div className="grid sm:grid-cols-3 gap-2.5">
                {(['pro', 'student', 'team'] as const).map((pid) => {
                  const p = TECH_PLANS[pid];
                  const active = selectedPlanId === pid;
                  const price = billing === 'yearly' ? p.yearlyPrice : p.monthlyPrice;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => setSelectedPlanId(pid)}
                      className={`p-3.5 rounded-lg border text-left transition-colors ${
                        active
                          ? 'border-2 border-[#B91C1C] bg-crimson-50/50 dark:bg-crimson-950/25'
                          : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600'
                      }`}
                    >
                      <div className="text-sm font-bold text-black dark:text-white">{p.name}</div>
                      <div className="mt-1 font-mono text-xs tabular-nums text-[#991B1B] dark:text-[#F87171] font-semibold">
                        ${price}
                        {pid === 'team' ? '/seat/mo' : '/mo'}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Billing Cycle Cards */}
              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setBilling('yearly')}
                  className={`p-4 rounded-lg border text-left transition-colors ${
                    billing === 'yearly'
                      ? 'border-2 border-[#B91C1C] bg-crimson-50/40 dark:bg-crimson-950/20'
                      : 'border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-black dark:text-white">
                      Annual Billing
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#B91C1C] text-white text-[10px] font-bold uppercase">
                      Save 45%
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-neutral-600 dark:text-neutral-400 font-mono tabular-nums">
                    ${plan.yearlyPrice}/mo billed yearly
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setBilling('monthly')}
                  className={`p-4 rounded-lg border text-left transition-colors ${
                    billing === 'monthly'
                      ? 'border-2 border-[#B91C1C] bg-crimson-50/40 dark:bg-crimson-950/20'
                      : 'border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  <div className="text-sm font-bold text-black dark:text-white">
                    Monthly Billing
                  </div>
                  <div className="mt-1 text-xs text-neutral-600 dark:text-neutral-400 font-mono tabular-nums">
                    ${plan.monthlyPrice}/mo · cancel anytime
                  </div>
                </button>
              </div>

              {/* Team Seats Stepper */}
              {selectedPlanId === 'team' && (
                <div className="p-4 rounded-lg bg-neutral-50 dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 text-[#B91C1C]" />
                    <div>
                      <div className="text-sm font-semibold text-black dark:text-white">
                        Number of Team Seats
                      </div>
                      <div className="text-xs text-neutral-500">
                        Minimum 2 seats · Assign members after checkout
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSeats((s) => Math.max(2, s - 1))}
                      className="w-8 h-8 rounded-lg border border-neutral-300 dark:border-neutral-700 font-bold hover:border-[#B91C1C]"
                    >
                      -
                    </button>
                    <span className="w-10 text-center font-mono font-bold tabular-nums">
                      {seats}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSeats((s) => Math.min(100, s + 1))}
                      className="w-8 h-8 rounded-lg border border-neutral-300 dark:border-neutral-700 font-bold hover:border-[#B91C1C]"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Payment Method Card */}
            <div className="bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-black dark:text-white">
                  2. Payment Details
                </h2>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded bg-neutral-100 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400">
                  Test Sandbox — No Real Charge
                </span>
              </div>

              {/* Payment Method Tabs */}
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'card', label: 'Card', icon: CreditCard },
                    { id: 'upi', label: 'UPI / Instant', icon: Smartphone },
                    { id: 'paypal', label: 'PayPal', icon: Wallet },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  const active = paymentMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                          : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-[#B91C1C]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {/* Card Fields */}
              {paymentMethod === 'card' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1.5">
                      Cardholder Name
                    </label>
                    <input
                      type="text"
                      value={cardholderName}
                      onChange={(e) => setCardholderName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] focus:outline-none focus:border-[#B91C1C]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                        Card Number
                      </label>
                      <span className="text-[11px] font-mono font-bold text-[#991B1B] dark:text-[#F87171]">
                        {detectCardBrand(cardNumber)}
                      </span>
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                      placeholder="4242 4242 4242 4242"
                      className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] focus:outline-none focus:border-[#B91C1C]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1.5">
                        Expiration (MM/YY)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                        placeholder="12/28"
                        className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] focus:outline-none focus:border-[#B91C1C]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1.5">
                        Security Code (CVC)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="424"
                        className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] focus:outline-none focus:border-[#B91C1C]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* UPI Fields */}
              {paymentMethod === 'upi' && (
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1.5">
                    UPI ID / Virtual Payment Address
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourname@okaxis"
                    className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] focus:outline-none focus:border-[#B91C1C]"
                  />
                </div>
              )}

              {/* PayPal Fields */}
              {paymentMethod === 'paypal' && (
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1.5">
                    PayPal Account Email
                  </label>
                  <input
                    type="email"
                    value={paypalEmail}
                    onChange={(e) => setPaypalEmail(e.target.value)}
                    placeholder="learner@example.com"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] focus:outline-none focus:border-[#B91C1C]"
                  />
                </div>
              )}

              {/* Billing Address */}
              <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1.5">
                    Billing Country
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] focus:outline-none focus:border-[#B91C1C]"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1.5">
                    ZIP / Postal Code
                  </label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="10001"
                    className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] focus:outline-none focus:border-[#B91C1C]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] font-semibold text-sm transition-colors disabled:opacity-50"
              >
                <Lock className="w-4 h-4" />
                {submitting
                  ? 'Activating your plan...'
                  : user
                  ? `Complete Purchase · $${pricing.total.toFixed(2)}`
                  : 'Sign In to Complete Purchase'}
              </button>
            </div>
          </form>

          {/* RIGHT COLUMN: Sticky Order Summary + Promo Code */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <div className="bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-neutral-800">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171]">
                    Order Summary
                  </div>
                  <h2 className="font-display text-lg font-bold text-black dark:text-white mt-0.5">
                    tech.com {plan.name}
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {billing === 'yearly' ? 'Billed annually' : 'Billed monthly'}
                    {effectiveSeats > 1 ? ` · ${effectiveSeats} seats` : ''}
                  </p>
                </div>
                <span className="font-mono text-sm font-bold tabular-nums text-black dark:text-white">
                  ${pricing.billedUnit}/mo
                </span>
              </div>

              {/* Promo Code Input */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#B91C1C]" />
                  Promo Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="TECH25"
                    className="flex-1 px-3 py-2 text-xs font-mono uppercase rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] focus:outline-none focus:border-[#B91C1C]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="px-4 py-2 rounded-lg bg-black dark:bg-white text-white dark:text-black text-xs font-semibold hover:opacity-90"
                  >
                    Apply
                  </button>
                </div>
                {promoError && (
                  <p className="text-xs text-[#B91C1C] dark:text-[#F87171]">{promoError}</p>
                )}
                {appliedPromo && (
                  <div className="flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-crimson-50 dark:bg-crimson-950/50 text-[#991B1B] dark:text-[#F87171]">
                    <span className="font-semibold">
                      {appliedPromo} · {PROMO_CODES[appliedPromo].percent}% off
                    </span>
                    <button
                      type="button"
                      onClick={() => setAppliedPromo(null)}
                      className="underline text-[11px]"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-neutral-600 dark:text-neutral-400">
                    {plan.name} ({pricing.months} mo{effectiveSeats > 1 ? ` × ${effectiveSeats}` : ''})
                  </span>
                  <span className="font-mono tabular-nums text-black dark:text-white">
                    ${pricing.subtotal.toFixed(2)}
                  </span>
                </div>
                {pricing.annualSavings > 0 && (
                  <div className="flex justify-between text-xs text-neutral-500">
                    <span>Annual billing savings</span>
                    <span className="font-mono tabular-nums text-[#991B1B] dark:text-[#F87171] font-semibold">
                      You save ${pricing.annualSavings.toFixed(2)}
                    </span>
                  </div>
                )}
                {pricing.promoDiscount > 0 && (
                  <div className="flex justify-between text-sm text-[#991B1B] dark:text-[#F87171]">
                    <span>Promo ({appliedPromo})</span>
                    <span className="font-mono tabular-nums font-semibold">
                      -${pricing.promoDiscount.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-neutral-500">
                  <span>Estimated Tax</span>
                  <span className="font-mono tabular-nums">$0.00</span>
                </div>
                <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex items-baseline justify-between">
                  <span className="font-display text-base font-bold text-black dark:text-white">
                    Total Due Today
                  </span>
                  <span className="font-display text-2xl font-bold tabular-nums text-[#991B1B] dark:text-[#F87171]">
                    ${pricing.total.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Included Features */}
              <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Included with {plan.name}
                </div>
                <ul className="space-y-2 text-xs text-neutral-700 dark:text-neutral-300">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#B91C1C] dark:text-[#F87171] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3 rounded-lg bg-neutral-50 dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 flex items-start gap-2.5 text-xs text-neutral-600 dark:text-neutral-400">
                <ShieldCheck className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
                <span>
                  14-day satisfaction guarantee. Cancel or switch plans anytime in tech.com Settings.
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
