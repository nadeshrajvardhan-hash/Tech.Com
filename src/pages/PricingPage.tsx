import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  Minus,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatFriendlyError } from '../lib/firebase';
import type { SubscriptionPlan } from '../types';

interface PlanSpec {
  id: SubscriptionPlan;
  name: string;
  tagline: string;
  segment: 'individual' | 'business';
  monthlyPrice: number;
  yearlyPrice: number;
  cta: string;
  highlight?: boolean;
  badge?: string;
  features: string[];
}

export const TECH_PLANS: Record<SubscriptionPlan, PlanSpec> = {
  free: {
    id: 'free',
    name: 'Basic',
    tagline: 'Start learning fundamentals free forever',
    segment: 'individual',
    monthlyPrice: 0,
    yearlyPrice: 0,
    cta: 'Start Free',
    features: [
      'First chapter of every interactive course',
      'Browser Python, SQL, Java & JS sandbox',
      'Daily coding practice sprints preview',
      'Skill assessments & score benchmarks',
      'Up to 3 saved cloud coding workspaces',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Premium',
    tagline: 'Everything you need to master tech & AI skills',
    segment: 'individual',
    monthlyPrice: 25,
    yearlyPrice: 14,
    cta: 'Upgrade to Premium',
    highlight: true,
    badge: 'Most Popular',
    features: [
      'Unlimited access to all courses & chapters',
      'All Career Tracks & Skill Tracks unlocked',
      'Unlimited Daily Practice & Skill Assessments',
      'All real-world portfolio Projects & Code-Alongs',
      'Verifiable Certifications & unlimited AI Teacher',
    ],
  },
  student: {
    id: 'student',
    name: 'Student',
    tagline: 'Full Premium access discounted for students',
    segment: 'individual',
    monthlyPrice: 15,
    yearlyPrice: 9,
    cta: 'Choose Student Plan',
    badge: 'Save 35%',
    features: [
      'Everything in tech.com Premium included',
      'Full Python, Java, SQL & AI curricula',
      'Unlimited AI Teacher classroom walkthroughs',
      'Verifiable career-ready certificates',
      'Unlimited browser coding notebooks',
    ],
  },
  team: {
    id: 'team',
    name: 'Teams',
    tagline: 'Upskill engineering & data teams at scale',
    segment: 'business',
    monthlyPrice: 39,
    yearlyPrice: 25,
    cta: 'Continue to Team Checkout',
    badge: '2+ Seats',
    features: [
      'Everything in Premium for every team seat',
      'Centralized license & seat management',
      'Custom curriculum & project studio publishing',
      'Team skill assessment & completion analytics',
      'Role-based access control & priority support',
    ],
  },
};

const COMPARISON_ROWS: Array<{
  feature: string;
  free: string | boolean;
  pro: string | boolean;
  student: string | boolean;
  team: string | boolean;
}> = [
  {
    feature: 'Interactive Python, Java & SQL courses',
    free: 'Chapter 1 free',
    pro: 'Unlimited',
    student: 'Unlimited',
    team: 'Unlimited + Custom',
  },
  {
    feature: 'Career Tracks & Skill Tracks',
    free: 'Preview',
    pro: 'All tracks',
    student: 'All tracks',
    team: 'All tracks',
  },
  {
    feature: 'Daily Practice sprints & XP leagues',
    free: 'Limited',
    pro: 'Unlimited',
    student: 'Unlimited',
    team: 'Unlimited',
  },
  {
    feature: 'Timed Skill Assessments (0–200 score)',
    free: 'Included',
    pro: 'Unlimited retakes',
    student: 'Unlimited retakes',
    team: 'Team benchmarks',
  },
  {
    feature: 'Interactive AI Teacher classroom',
    free: 'Standard',
    pro: 'Unlimited',
    student: 'Unlimited',
    team: 'Unlimited',
  },
  {
    feature: 'Browser Python, SQL, Java & JS sandbox',
    free: '3 workspaces',
    pro: 'Unlimited',
    student: 'Unlimited',
    team: 'Unlimited',
  },
  {
    feature: 'Industry-recognized Certifications',
    free: false,
    pro: true,
    student: true,
    team: true,
  },
  {
    feature: 'Admin Curriculum Studio & RBAC analytics',
    free: false,
    pro: false,
    student: false,
    team: true,
  },
];

const PRICING_FAQS = [
  {
    q: 'Can I switch between Annual and Monthly billing anytime?',
    a: 'Yes. You can change your plan or billing cadence at any time from tech.com Pricing or your Account Settings page.',
  },
  {
    q: 'Are promo codes supported at checkout?',
    a: 'Yes. On the tech.com checkout page you can apply TECH25 (25% off), STUDENT50 (50% off), or DATACAMP (20% off) to preview live order discounts.',
  },
  {
    q: 'What happens to my XP, streaks, and certificates if I change plans?',
    a: 'Your XP, daily streak, completed lessons, and earned verifiable certificates stay permanently tied to your tech.com account.',
  },
  {
    q: 'How do Teams seats work?',
    a: 'Select the number of seats (from 2 to 100) before proceeding to checkout. Every seat receives full Premium access plus Admin Studio and team reporting.',
  },
];

export function PricingPage() {
  const navigate = useNavigate();
  const { user, profile, updateProfile, showToast } = useApp();
  const [audience, setAudience] = useState<'all' | 'individual' | 'business'>('all');
  const [billing, setBilling] = useState<'yearly' | 'monthly'>('yearly');
  const [teamSeats, setTeamSeats] = useState<number>(5);
  const [confirmFreeModal, setConfirmFreeModal] = useState(false);
  const [updatingFree, setUpdatingFree] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const visiblePlans = (['free', 'pro', 'student', 'team'] as SubscriptionPlan[])
    .map((id) => TECH_PLANS[id])
    .filter((p) => audience === 'all' || p.segment === audience);

  const handleSelectPlan = (plan: PlanSpec) => {
    if (plan.id === 'free') {
      if (!user) {
        navigate('/signup?redirect=/dashboard');
        return;
      }
      if (profile?.plan && profile.plan !== 'free') {
        setConfirmFreeModal(true);
      } else {
        navigate('/dashboard');
      }
      return;
    }

    const seatsParam = plan.id === 'team' ? `&seats=${teamSeats}` : '';
    navigate(`/checkout?plan=${plan.id}&billing=${billing}${seatsParam}`);
  };

  const confirmDowngradeToFree = async () => {
    setUpdatingFree(true);
    try {
      await updateProfile({ plan: 'free' });
      showToast('Your tech.com subscription was switched to Basic (Free).', 'success');
      setConfirmFreeModal(false);
    } catch (err) {
      showToast(formatFriendlyError(err, 'Unable to update your plan right now.'), 'error');
    } finally {
      setUpdatingFree(false);
    }
  };

  return (
    <div className="bg-[#FAFAFA] dark:bg-[#050505] text-black dark:text-white">
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-[#8B0D1A] via-[#991B1B] to-[#0A0A0A] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/15 border border-white/20 text-xs font-semibold uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            tech.com Plans & Subscriptions
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-white text-balance max-w-3xl mx-auto">
            Choose the plan that accelerates your coding & AI career.
          </h1>
          <p className="mt-3 text-sm sm:text-base text-white/80 max-w-2xl mx-auto">
            Start free on Chapter 1 of every course, or unlock unlimited interactive courses, daily coding practice, skill assessments, and verifiable certifications.
          </p>

          {/* Controls: Audience Switch + Billing Cycle */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <div className="inline-flex items-center p-1 rounded-lg bg-black/40 border border-white/15">
              {(
                [
                  { id: 'all', label: 'All Plans', icon: Sparkles },
                  { id: 'individual', label: 'Individuals', icon: User },
                  { id: 'business', label: 'Teams & Business', icon: Building2 },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = audience === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAudience(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors ${
                      active
                        ? 'bg-white text-black shadow-xs'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="inline-flex items-center p-1 rounded-lg bg-black/40 border border-white/15">
              <button
                type="button"
                onClick={() => setBilling('yearly')}
                className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
                  billing === 'yearly'
                    ? 'bg-white text-black shadow-xs'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                Annual{' '}
                <span className="ml-1 text-[10px] font-bold uppercase text-[#B91C1C]">
                  Save 45%
                </span>
              </button>
              <button
                type="button"
                onClick={() => setBilling('monthly')}
                className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
                  billing === 'monthly'
                    ? 'bg-white text-black shadow-xs'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        {/* Pricing Cards Grid */}
        <div
          className={`grid gap-6 ${
            visiblePlans.length === 1
              ? 'max-w-lg mx-auto'
              : visiblePlans.length === 3
              ? 'md:grid-cols-3'
              : 'sm:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          {visiblePlans.map((plan) => {
            const unitPrice = billing === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
            const isCurrent = Boolean(user && profile?.plan === plan.id);
            const annualTotal =
              plan.id === 'team' ? unitPrice * 12 * teamSeats : unitPrice * 12;

            return (
              <div
                key={plan.id}
                className={`relative rounded-xl border p-6 flex flex-col justify-between transition-all ${
                  plan.highlight
                    ? 'border-2 border-[#B91C1C] bg-white dark:bg-[#0D0D0D] shadow-lg'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0D0D0D]'
                }`}
              >
                {plan.badge && (
                  <div
                    className={`absolute -top-3 left-6 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                      plan.highlight
                        ? 'bg-[#B91C1C] text-white'
                        : 'bg-black dark:bg-white text-white dark:text-black'
                    }`}
                  >
                    {plan.badge}
                  </div>
                )}

                <div>
                  <h2 className="font-display text-xl font-bold text-black dark:text-white">
                    {plan.name}
                  </h2>
                  <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
                    {plan.tagline}
                  </p>

                  <div className="mt-5 pb-5 border-b border-neutral-200 dark:border-neutral-800">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-4xl font-bold text-black dark:text-white tabular-nums">
                        ${unitPrice}
                      </span>
                      <span className="text-xs text-neutral-500 dark:text-neutral-400">
                        {unitPrice === 0
                          ? 'forever'
                          : plan.id === 'team'
                          ? '/ seat / mo'
                          : '/ month'}
                      </span>
                    </div>

                    {unitPrice > 0 && billing === 'yearly' && (
                      <div className="mt-1.5 flex items-center gap-2 text-xs">
                        <span className="line-through text-neutral-400 tabular-nums">
                          ${plan.monthlyPrice}/mo
                        </span>
                        <span className="font-mono tabular-nums text-[#991B1B] dark:text-[#F87171] font-semibold">
                          ${annualTotal.toLocaleString()} billed annually
                        </span>
                      </div>
                    )}

                    {/* Team Seat Picker */}
                    {plan.id === 'team' && (
                      <div className="mt-4 p-3 rounded-lg bg-neutral-50 dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800">
                        <div className="flex items-center justify-between text-xs mb-2">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-black dark:text-white">
                            <Users className="w-3.5 h-3.5 text-[#B91C1C]" />
                            Team Seats
                          </span>
                          <span className="font-mono font-bold tabular-nums text-[#991B1B] dark:text-[#F87171]">
                            {teamSeats} seats
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setTeamSeats((s) => Math.max(2, s - 1))}
                            className="w-7 h-7 rounded-md border border-neutral-300 dark:border-neutral-700 text-xs font-bold hover:border-[#B91C1C]"
                          >
                            -
                          </button>
                          <input
                            type="range"
                            min={2}
                            max={50}
                            value={teamSeats}
                            onChange={(e) => setTeamSeats(Number(e.target.value))}
                            className="flex-1 accent-[#B91C1C]"
                          />
                          <button
                            type="button"
                            onClick={() => setTeamSeats((s) => Math.min(100, s + 1))}
                            className="w-7 h-7 rounded-md border border-neutral-300 dark:border-neutral-700 text-xs font-bold hover:border-[#B91C1C]"
                          >
                            +
                          </button>
                        </div>
                        <div className="mt-1.5 text-[11px] font-mono tabular-nums text-neutral-500">
                          Est. ${(unitPrice * teamSeats).toLocaleString()}/mo total
                        </div>
                      </div>
                    )}
                  </div>

                  <ul className="mt-5 space-y-2.5 text-sm text-neutral-700 dark:text-neutral-300">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171] shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => handleSelectPlan(plan)}
                  className={`mt-8 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors ${
                    isCurrent
                      ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 cursor-default'
                      : plan.highlight
                      ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                      : 'border border-neutral-300 dark:border-neutral-700 text-black dark:text-white hover:border-[#B91C1C] hover:text-[#991B1B] dark:hover:text-[#F87171]'
                  }`}
                >
                  {isCurrent ? 'Current Plan' : plan.cta}
                  {!isCurrent && <ArrowRight className="w-4 h-4" />}
                </button>
              </div>
            );
          })}
        </div>

        {/* Guarantee Strip */}
        <div className="p-5 rounded-xl bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-crimson-50 dark:bg-crimson-950/60 text-[#B91C1C] dark:text-[#F87171] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-black dark:text-white">
                Instant activation · Cancel anytime · Promo codes supported
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                Try promo code <span className="font-mono font-bold text-[#991B1B] dark:text-[#F87171]">TECH25</span> on the tech.com checkout page for 25% off.
              </p>
            </div>
          </div>
          <Link
            to={`/checkout?plan=pro&billing=${billing}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-black dark:bg-white text-white dark:text-black text-xs font-semibold hover:opacity-90 whitespace-nowrap"
          >
            Go to Checkout
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Full DataCamp-Style Feature Comparison Table */}
        <div className="bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
          <div className="px-6 py-5 border-b border-neutral-200 dark:border-neutral-800">
            <h2 className="font-display text-xl font-bold text-black dark:text-white">
              Compare every plan feature
            </h2>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">
              See how tech.com Basic, Premium, Student, and Teams plans compare side by side.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#121212]">
                  <th className="px-6 py-3.5 font-semibold text-black dark:text-white">
                    Feature
                  </th>
                  <th className="px-6 py-3.5 font-semibold text-black dark:text-white">
                    Basic
                  </th>
                  <th className="px-6 py-3.5 font-semibold text-[#991B1B] dark:text-[#F87171]">
                    Premium
                  </th>
                  <th className="px-6 py-3.5 font-semibold text-black dark:text-white">
                    Student
                  </th>
                  <th className="px-6 py-3.5 font-semibold text-black dark:text-white">
                    Teams
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="px-6 py-3.5 font-medium text-black dark:text-white">
                      {row.feature}
                    </td>
                    {(['free', 'pro', 'student', 'team'] as const).map((k) => {
                      const val = row[k];
                      return (
                        <td
                          key={k}
                          className={`px-6 py-3.5 ${
                            k === 'pro'
                              ? 'bg-crimson-50/40 dark:bg-crimson-950/15 font-medium text-black dark:text-white'
                              : 'text-neutral-600 dark:text-neutral-300'
                          }`}
                        >
                          {typeof val === 'boolean' ? (
                            val ? (
                              <Check className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
                            ) : (
                              <Minus className="w-4 h-4 text-neutral-400" />
                            )
                          ) : (
                            val
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pricing FAQ Accordion */}
        <div className="max-w-3xl mx-auto space-y-4">
          <h2 className="font-display text-2xl font-bold text-black dark:text-white text-center mb-6">
            Frequently asked billing questions
          </h2>
          {PRICING_FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-semibold text-sm text-black dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-900/60"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-neutral-400 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Confirm Switch Back to Basic Free Plan */}
      {confirmFreeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmFreeModal(false)}
        >
          <div
            className="max-w-md w-full bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-black dark:text-white">
                Switch to Basic (Free)?
              </h3>
              <button
                type="button"
                onClick={() => setConfirmFreeModal(false)}
                className="p-1 text-neutral-400 hover:text-black dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Your learning history, XP, streaks, and certificates will remain saved on tech.com, and your plan will change to Basic ($0/mo).
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmFreeModal(false)}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-neutral-200 dark:border-neutral-700"
              >
                Keep Current Plan
              </button>
              <button
                type="button"
                disabled={updatingFree}
                onClick={confirmDowngradeToFree}
                className="px-5 py-2 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] disabled:opacity-50"
              >
                {updatingFree ? 'Switching...' : 'Switch to Basic'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
