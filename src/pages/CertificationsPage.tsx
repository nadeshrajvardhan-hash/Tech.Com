import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Copy,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { CERTIFICATIONS } from '../data/catalog';
import { useApp } from '../context/AppContext';
import { db, formatFriendlyError } from '../lib/firebase';
import type { CertificateRecord } from '../types';

export function CertificationsCatalogPage() {
  const { certificates } = useApp();
  const [category, setCategory] = useState('');
  const categories = Array.from(new Set(CERTIFICATIONS.map((c) => c.category)));
  const filtered = category
    ? CERTIFICATIONS.filter((c) => c.category === category)
    : CERTIFICATIONS;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
            Verified Technical Credentials
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
            Certifications & Assessments
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400 max-w-2xl">
            Prove practical fluency through timed technical assessments. Passing at 70% or above issues a verifiable credential with a permanent verification ID.
          </p>
        </div>
        <Link
          to="/my-certificates"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 self-start whitespace-nowrap"
        >
          <Award className="w-4 h-4 text-emerald-600" />
          My Certificates ({certificates.length})
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        <button
          type="button"
          onClick={() => setCategory('')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            category === ''
              ? 'bg-emerald-600 text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
              category === cat
                ? 'bg-emerald-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((cert) => {
          const earned = certificates.find((c) => c.certificationId === cert.id);
          return (
            <div
              key={cert.slug}
              className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
                  <span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      {cert.category}
                    </span>{' '}
                    · {cert.difficulty} · {cert.durationMinutes} min
                  </span>
                  {earned && (
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      Earned ({earned.score}%)
                    </span>
                  )}
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2">
                  {cert.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                  {cert.description}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
                  Skills measured: {cert.skillsMeasured.join(' · ')}
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-500 tabular-nums">
                  Pass mark: {cert.passingScore}% · {cert.questions.length} questions
                </span>
                <Link
                  to={`/certifications/${cert.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  {earned ? 'View Details' : 'Take Assessment'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CertificationDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, certificates, issueCertificate, showToast } = useApp();

  const cert = CERTIFICATIONS.find((c) => c.slug === slug);
  const existingEarned = certificates.find((c) => c.certificationId === cert?.id);

  const [phase, setPhase] = useState<'overview' | 'exam' | 'result'>('overview');
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState((cert?.durationMinutes || 15) * 60);
  const [score, setScore] = useState(0);
  const [issuedCert, setIssuedCert] = useState<CertificateRecord | null>(
    existingEarned || null
  );
  const [submitting, setSubmitting] = useState(false);
  const autoSubmittedRef = useRef(false);

  const submitExam = useCallback(async () => {
    if (!cert || submitting) return;
    setSubmitting(true);
    try {
      let correct = 0;
      for (const q of cert.questions) {
        if (answers[q.id] === q.correctIndex) correct++;
      }
      const pct = Math.round((correct / cert.questions.length) * 100);
      setScore(pct);
      if (pct >= cert.passingScore) {
        const record = await issueCertificate(cert.id, cert.title, pct);
        if (record) setIssuedCert(record);
      }
      setPhase('result');
    } catch (err) {
      showToast(formatFriendlyError(err, 'Unable to record your assessment result.'), 'error');
    } finally {
      setSubmitting(false);
    }
  }, [answers, cert, issueCertificate, showToast, submitting]);

  useEffect(() => {
    setPhase('overview');
    setCurrentQ(0);
    setAnswers({});
    setSecondsLeft((cert?.durationMinutes || 15) * 60);
    setScore(0);
    setIssuedCert(existingEarned || null);
    autoSubmittedRef.current = false;
  }, [cert?.slug, cert?.durationMinutes]);

  useEffect(() => {
    if (phase === 'overview' && existingEarned) {
      setIssuedCert(existingEarned);
    }
  }, [existingEarned, phase]);

  useEffect(() => {
    if (phase !== 'exam') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'exam' && secondsLeft === 0 && !autoSubmittedRef.current && !submitting) {
      autoSubmittedRef.current = true;
      showToast('Time expired — submitting your assessment automatically.', 'info');
      void submitExam();
    }
  }, [phase, secondsLeft, submitting, submitExam, showToast]);

  if (!cert) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Certification not found</h1>
        <Link to="/certifications" className="text-emerald-600 font-semibold">
          Back to Certifications
        </Link>
      </div>
    );
  }

  const startExam = () => {
    if (!user) {
      showToast('Sign in to take a certification assessment and earn a credential.', 'info');
      navigate(`/login?redirect=/certifications/${cert.slug}`);
      return;
    }
    autoSubmittedRef.current = false;
    setAnswers({});
    setCurrentQ(0);
    setSecondsLeft(cert.durationMinutes * 60);
    setPhase('exam');
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {phase === 'overview' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-6">
          <div>
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
              {cert.category} · {cert.difficulty} · {cert.durationMinutes} minute timed exam
            </p>
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white mb-3">
              {cert.title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {cert.description}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-2">
                Skills Measured
              </h2>
              <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
                {cert.skillsMeasured.map((s) => (
                  <li key={s}>• {s}</li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-2">
                Eligibility & Passing Rules
              </h2>
              <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
                {cert.eligibility.map((e) => (
                  <li key={e}>• {e}</li>
                ))}
                <li>• {cert.questions.length} technical multiple-choice questions</li>
              </ul>
            </div>
          </div>

          <div className="pt-4 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={startExam}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
            >
              Start Timed Assessment
              <ArrowRight className="w-4 h-4" />
            </button>
            {existingEarned && (
              <Link
                to={`/verify/${existingEarned.verificationCode}`}
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400"
              >
                <ShieldCheck className="w-4 h-4" />
                View Earned Certificate ({existingEarned.score}%)
              </Link>
            )}
          </div>
        </div>
      )}

      {phase === 'exam' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {cert.title}
              </h1>
              <p className="text-xs text-slate-500">
                Question {currentQ + 1} of {cert.questions.length}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
              <Clock className="w-4 h-4 text-emerald-600" />
              {formatTimer(secondsLeft)}
            </div>
          </div>

          {/* Question Navigator */}
          <div className="flex flex-wrap gap-2">
            {cert.questions.map((q, idx) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentQ(idx)}
                className={`w-9 h-9 rounded-lg text-xs font-mono font-semibold transition-colors ${
                  idx === currentQ
                    ? 'bg-emerald-600 text-white'
                    : answers[q.id] !== undefined
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>

          {/* Active Question */}
          {(() => {
            const q = cert.questions[currentQ];
            return (
              <div className="space-y-4">
                <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                  {q.question}
                </h2>
                <div className="space-y-3">
                  {q.options.map((opt, idx) => {
                    const selected = answers[q.id] === idx;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: idx }))
                        }
                        className={`w-full text-left p-4 rounded-lg border text-sm transition-colors ${
                          selected
                            ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-medium'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <button
              type="button"
              disabled={currentQ === 0}
              onClick={() => setCurrentQ((c) => Math.max(0, c - 1))}
              className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
            >
              Previous
            </button>
            {currentQ < cert.questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentQ((c) => c + 1)}
                className="px-5 py-2 text-sm font-semibold rounded-lg bg-slate-900 dark:bg-emerald-600 text-white"
              >
                Next Question
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={submitExam}
                className="px-6 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {submitting ? 'Grading...' : 'Submit Assessment'}
              </button>
            )}
          </div>
        </div>
      )}

      {phase === 'result' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-6">
          {score >= cert.passingScore ? (
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          ) : (
            <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
          )}
          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              {score >= cert.passingScore ? 'Assessment Passed' : 'Assessment Not Passed'}
            </h1>
            <p className="mt-2 text-lg font-mono tabular-nums text-slate-700 dark:text-slate-300">
              Final Score: {score}% (Required: {cert.passingScore}%)
            </p>
          </div>

          {score >= cert.passingScore && issuedCert ? (
            <div className="max-w-lg mx-auto p-6 rounded-xl border border-emerald-600/50 bg-emerald-50/40 dark:bg-emerald-950/30 space-y-3">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Verifiable Certificate Issued
              </div>
              <div className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {issuedCert.certificationTitle}
              </div>
              <div className="text-sm text-slate-700 dark:text-slate-300">
                Awarded to <strong>{issuedCert.userName}</strong>
              </div>
              <div className="text-xs font-mono text-slate-500">
                Verification ID: {issuedCert.verificationCode}
              </div>
              <div className="pt-2 flex justify-center gap-3">
                <Link
                  to={`/verify/${issuedCert.verificationCode}`}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  Open Verification Page
                </Link>
                <Link
                  to="/my-certificates"
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
                >
                  My Certificates
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                Certificates are only awarded once the passing score of {cert.passingScore}% is reached. Review the course material and retry whenever ready.
              </p>
              <button
                type="button"
                onClick={startExam}
                className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
              >
                Retake Assessment
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function MyCertificatesPage() {
  const { user, certificates, showToast } = useApp();

  const copyVerifyLink = (code: string) => {
    const url = `${window.location.origin}/verify/${code}`;
    navigator.clipboard.writeText(url).catch(() => {});
    showToast('Verification link copied to clipboard.', 'success');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            My Certificates
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Shareable credentials backed by permanent verification IDs.
          </p>
        </div>
        <Link
          to="/certifications"
          className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
        >
          Browse Exams
        </Link>
      </div>

      {!user ? (
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Sign in to view your earned certificates.
        </p>
      ) : certificates.length === 0 ? (
        <div className="p-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-center">
          <Award className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="font-display text-lg font-semibold mb-1">No certificates yet</p>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
            Pass any technical assessment with 70% or higher to earn your first certificate.
          </p>
          <Link
            to="/certifications"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 text-white"
          >
            Take Your First Exam
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {certificates.map((cert) => (
            <div
              key={cert.id}
              className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                    Verified Credential
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {cert.certificationTitle}
                  </h2>
                </div>
                <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {cert.score}%
                </span>
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400">
                Awarded to <strong className="text-slate-900 dark:text-white">{cert.userName}</strong>
              </div>
              <div className="text-xs font-mono text-slate-500">
                ID: {cert.verificationCode}
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
                <Link
                  to={`/verify/${cert.verificationCode}`}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-emerald-600 text-white"
                >
                  View Certificate
                </Link>
                <button
                  type="button"
                  onClick={() => copyVerifyLink(cert.verificationCode)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Verification URL
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function CertificateVerifyPage() {
  const { code } = useParams();
  const [loading, setLoading] = useState(true);
  const [cert, setCert] = useState<CertificateRecord | null>(null);

  useEffect(() => {
    if (!code) {
      setLoading(false);
      return;
    }
    getDoc(doc(db, 'certificates', code))
      .then((snap) => {
        if (snap.exists()) {
          setCert({ id: snap.id, ...(snap.data() as Omit<CertificateRecord, 'id'>) });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [code]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center text-sm text-slate-500">
        Verifying credential record...
      </div>
    );
  }

  if (!cert) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <XCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h1 className="font-display text-2xl font-bold mb-2">Certificate Not Found</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          No valid credential exists for verification code <code className="font-mono">{code}</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="bg-white dark:bg-slate-900 border-2 border-emerald-600/60 rounded-2xl p-10 text-center space-y-6">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <ShieldCheck className="w-4 h-4" />
          Authentic tech.com Credential
        </div>
        <div className="font-display text-sm tracking-wide text-slate-500 uppercase">
          Certificate of Technical Achievement
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
          {cert.certificationTitle}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          This certifies that
        </p>
        <div className="font-display text-2xl font-bold text-emerald-700 dark:text-emerald-400">
          {cert.userName}
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          successfully completed the timed tech.com technical assessment with a verified score of{' '}
          <strong className="font-mono text-slate-900 dark:text-white">{cert.score}%</strong>.
        </p>

        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-slate-500">
          <span>Verification ID: {cert.verificationCode}</span>
          <button
            type="button"
            onClick={() => window.print()}
            className="font-sans px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}
