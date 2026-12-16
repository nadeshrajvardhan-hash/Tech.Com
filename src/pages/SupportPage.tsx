import { useState } from 'react';
import { Check, ChevronDown, Copy, Mail } from 'lucide-react';
import { useApp } from '../context/AppContext';

const SUPPORT_EMAIL = 'nadesh.rajvardhan@gmail.com';

const SUPPORT_FAQS = [
  {
    q: 'How do I contact tech.com support?',
    a: `Support is handled directly via email at ${SUPPORT_EMAIL}. Send us an email with your account email address and details of your question.`,
  },
  {
    q: 'Are all courses, the Universal Compiler, and AI Tutor free to use?',
    a: 'Yes. Every interactive course, Daily Practice sprint, Career & Skill Track, the Universal Multi-Language Compiler, and the AI Tutor are included with your signed-in tech.com account.',
  },
  {
    q: 'Which languages and built-in libraries run in the Universal Compiler?',
    a: 'Python (with numpy, pandas, scipy, scikit-learn, sympy, matplotlib, math, statistics, json), SQL (SQLite with preloaded sample tables), JavaScript (ES2024), Java (JDK stdlib), C++17 (STL & <bits/stdc++.h>), HTML5, and CSS3 all run ready out of the box without manual package installs.',
  },
  {
    q: 'How do I sign in or update my profile name?',
    a: 'You can sign in or create an account with Google, GitHub, or Email & Password, and update your name and learning goals anytime from your User Status page or Account Settings.',
  },
];

export function SupportPage() {
  const { showToast } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      showToast(`Copied ${SUPPORT_EMAIL}`, 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(`Email: ${SUPPORT_EMAIL}`, 'info');
    }
  };

  return (
    <div className="bg-[#FAFAFA] dark:bg-[#050505] text-black dark:text-white min-h-[calc(100vh-4rem)]">
      {/* Banner */}
      <section className="bg-gradient-to-br from-[#8B0D1A] via-[#991B1B] to-[#0A0A0A] text-white border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/15 border border-white/20 text-xs font-semibold uppercase tracking-wider mb-3">
            <Mail className="w-3.5 h-3.5" />
            Email Support
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
            Contact &amp; Support
          </h1>
          <p className="mt-2 text-sm sm:text-base text-white/80 max-w-2xl">
            For account help, course feedback, or technical questions, contact us directly via email.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        {/* Email-Only Support Card */}
        <div className="p-7 sm:p-8 rounded-2xl bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171]">
              <Mail className="w-4 h-4" />
              Official Support Email Only
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-black dark:text-white">
              {SUPPORT_EMAIL}
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 max-w-xl">
              Send your questions, bug reports, or account inquiries directly to this email address. We handle all support strictly by email.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('tech.com Support Request')}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold transition-colors"
            >
              <Mail className="w-4 h-4" />
              Email Support
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#141414] hover:bg-neutral-100 dark:hover:bg-neutral-800 text-sm font-semibold transition-colors"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              {copied ? 'Copied' : 'Copy Email'}
            </button>
          </div>
        </div>

        {/* Helpful FAQs */}
        <div className="bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-7 space-y-4">
          <h2 className="font-display text-lg font-bold text-black dark:text-white">
            Frequently Asked Questions
          </h2>
          <div className="space-y-2.5">
            {SUPPORT_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left text-sm font-semibold text-black dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-900"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-3.5 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
