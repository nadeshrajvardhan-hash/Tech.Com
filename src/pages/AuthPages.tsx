import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatFriendlyError } from '../lib/firebase';
import type { Difficulty } from '../types';

export function AuthPage({ mode }: { mode: 'login' | 'signup' | 'forgot' }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile, signIn } = useApp();
  const redirect = searchParams.get('redirect') || '';

  useEffect(() => {
    if (user && profile) {
      if (redirect) {
        navigate(redirect, { replace: true });
      } else {
        navigate('/status', { replace: true });
      }
    }
  }, [user, profile, redirect, navigate]);

  return (
    <div className="max-w-md mx-auto px-4 py-20">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-6">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
            tech.com Account
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {mode === 'signup'
              ? 'Create your free account'
              : mode === 'forgot'
              ? 'Account recovery'
              : 'Welcome back'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {mode === 'forgot'
              ? 'Use the Forgot password link on the Sign In screen for email accounts, or recover directly via Google or GitHub.'
              : 'Sign in with Google, GitHub, or Email to view your learner status, enrolled courses, XP streaks, and AI Tutor sessions.'}
          </p>
        </div>

        <button
          type="button"
          onClick={signIn}
          className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] transition-colors"
        >
          <ShieldCheck className="w-4 h-4" />
          Continue with Google
        </button>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
          {mode === 'signup' ? (
            <>
              <span>Already have an account?</span>
              <Link to="/login" className="font-semibold text-[#991B1B] dark:text-[#F87171]">
                Log in
              </Link>
            </>
          ) : (
            <>
              <span>New to tech.com?</span>
              <Link to="/signup" className="font-semibold text-[#991B1B] dark:text-[#F87171]">
                Start Free
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const INTEREST_TOPICS = [
  'Python',
  'SQL',
  'AI',
  'Machine Learning',
  'Data Science',
  'Data Analysis',
  'JavaScript',
  'FastAPI',
  'Cloud Computing',
];

const GOALS = [
  'Land a Data Analyst or Data Scientist role',
  'Build production AI & FastAPI applications',
  'Automate analytics and reporting workflows',
  'Build real-world coding skills across Python, C++, Java, SQL, HTML & CSS',
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const { user, profile, courses, updateProfile, enrollInItem, showToast } = useApp();
  const [step, setStep] = useState(1);
  const [interests, setInterests] = useState<string[]>(
    profile?.interests?.length ? profile.interests : ['Python']
  );
  const [skillLevel, setSkillLevel] = useState<Difficulty>(
    profile?.skillLevel || 'Beginner'
  );
  const [learningGoal, setLearningGoal] = useState(
    profile?.learningGoal || GOALS[0]
  );
  const [weeklyGoalMinutes, setWeeklyGoalMinutes] = useState(
    profile?.weeklyGoalMinutes || 120
  );
  const [saving, setSaving] = useState(false);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Sign in first</h1>
        <Link to="/signup" className="text-emerald-600 font-semibold">
          Go to Sign Up
        </Link>
      </div>
    );
  }

  const toggleTopic = (topic: string) => {
    setInterests((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const recommended = courses
    .filter(
      (c) =>
        interests.some((i) => i.toLowerCase() === c.technology.toLowerCase()) ||
        c.difficulty === skillLevel
    )
    .slice(0, 3);

  const finishOnboarding = async (enrollSlug?: string) => {
    setSaving(true);
    try {
      await updateProfile({
        interests: interests.length > 0 ? interests : ['Python'],
        skillLevel,
        learningGoal,
        weeklyGoalMinutes,
        onboardingCompleted: true,
      });
      if (enrollSlug) {
        await enrollInItem(enrollSlug, 'course');
        navigate(`/courses/${enrollSlug}`);
      } else {
        showToast('Learning path personalized!', 'success');
        navigate('/dashboard');
      }
    } catch (err) {
      showToast(formatFriendlyError(err, 'Unable to save onboarding preferences.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-14">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-8">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Step {step} of 4 · Personalize your curriculum
          </p>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`h-1.5 w-8 rounded-full ${
                  s <= step ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-slate-800'
                }`}
              />
            ))}
          </div>
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              What do you want to learn first?
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Select one or more topics to tailor your dashboard recommendations.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              {INTEREST_TOPICS.map((topic) => {
                const active = interests.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => toggleTopic(topic)}
                    className={`px-4 py-3 rounded-lg border text-sm font-medium text-left flex items-center justify-between transition-colors ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <span>{topic}</span>
                    {active && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              What is your current skill level?
            </h1>
            <div className="space-y-3 pt-2">
              {(
                [
                  { id: 'Beginner', desc: 'New to coding or transitioning from spreadsheets.' },
                  { id: 'Intermediate', desc: 'Comfortable writing scripts or SQL queries independently.' },
                  { id: 'Advanced', desc: 'Shipping production backends, ML models, or cloud infrastructure.' },
                ] as const
              ).map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setSkillLevel(lvl.id)}
                  className={`w-full text-left p-4 rounded-lg border transition-colors ${
                    skillLevel === lvl.id
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="font-semibold text-sm text-slate-900 dark:text-white">
                    {lvl.id}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {lvl.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Set your primary goal & weekly pace
            </h1>
            <div className="space-y-2.5">
              {GOALS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setLearningGoal(g)}
                  className={`w-full text-left p-3.5 rounded-lg border text-sm transition-colors ${
                    learningGoal === g
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 font-medium'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Weekly study target: <span className="font-mono text-emerald-700 dark:text-emerald-400">{weeklyGoalMinutes} minutes/week</span>
              </label>
              <input
                type="range"
                min={30}
                max={420}
                step={30}
                value={weeklyGoalMinutes}
                onChange={(e) => setWeeklyGoalMinutes(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Recommended starting courses
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Jump straight into a recommended course or head to your personalized dashboard.
            </p>
            <div className="space-y-3 pt-2">
              {recommended.map((c) => (
                <div
                  key={c.slug}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                      {c.technology} · {c.difficulty} · {c.durationHours}h
                    </div>
                    <div className="font-semibold text-sm text-slate-900 dark:text-white">
                      {c.title}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => finishOnboarding(c.slug)}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 whitespace-nowrap shrink-0"
                  >
                    Enroll & Start
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
            >
              Back
            </button>
          ) : (
            <div />
          )}
          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => finishOnboarding()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold rounded-lg bg-slate-900 dark:bg-emerald-600 text-white"
            >
              {saving ? 'Saving...' : 'Go to Dashboard'}
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
