import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Menu,
  Search,
  X,
  LogOut,
  LayoutDashboard,
  BookOpen,
  User,
  Settings,
  Award,
  ShieldCheck,
  Terminal,
  Bot,
  Layers,
  LifeBuoy,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORIES, RESOURCES, TRACKS } from '../data/catalog';
import { SKILL_DOCS } from '../data/skillDocs';
import { ThemeModeSwitch } from './ThemeModeSwitch';
import { ChatbotWidget } from './ChatbotWidget';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, profile, isAdmin, isOwner, signOutUser, courses, toast } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openDropdown, setOpenDropdown] = useState<'courses' | 'tracks' | 'account' | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setOpenDropdown(null);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setOpenDropdown(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        courses: courses.slice(0, 4),
        tracks: TRACKS.slice(0, 3),
        docs: SKILL_DOCS.slice(0, 3),
        resources: [] as typeof RESOURCES,
      };
    }
    return {
      courses: courses
        .filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.technology.toLowerCase().includes(q) ||
            c.category.toLowerCase().includes(q)
        )
        .slice(0, 5),
      tracks: TRACKS.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
      ).slice(0, 4),
      docs: SKILL_DOCS.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.skill.toLowerCase().includes(q) ||
          d.summary.toLowerCase().includes(q) ||
          d.sections.some((sec) => sec.heading.toLowerCase().includes(q))
      ).slice(0, 4),
      resources: RESOURCES.filter((r) =>
        r.title.toLowerCase().includes(q)
      ).slice(0, 3),
    };
  }, [searchQuery, courses]);

  // Hide chrome inside full-bleed interactive lesson player
  const isLessonPlayer = location.pathname.startsWith('/learn/');
  if (isLessonPlayer) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#050505] text-black dark:text-white">
        {children}
        {toast && (
          <div
            role="status"
            className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg border text-sm font-medium shadow-lg ${
              toast.type === 'error'
                ? 'bg-[#7F1D1D] text-white border-[#DC2626]'
                : toast.type === 'success'
                ? 'bg-[#991B1B] text-white border-[#DC2626]'
                : 'bg-black text-white border-neutral-700'
            }`}
          >
            {toast.message}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#050505] text-black dark:text-white">
      {/* Sticky 3-Zone Crimson Top Bar */}
      <header
        ref={navRef}
        className="sticky top-0 z-40 h-16 bg-[#991B1B] dark:bg-[#7F0D18] text-white border-b border-[#7F1D1D] dark:border-[#991B1B]/60 shadow-sm"
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 inline-flex items-baseline gap-0.5"
          >
            <span>tech</span>
            <span className="text-xs font-mono font-semibold text-white/75">.com</span>
          </Link>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-5 text-sm font-medium text-white/90">
            <Link
              to="/dashboard"
              className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                location.pathname === '/dashboard'
                  ? 'text-white font-semibold'
                  : 'text-white/90 hover:text-white'
              }`}
            >
              Dashboard
            </Link>
            {/* Courses Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((d) => (d === 'courses' ? null : 'courses'))
                }
                className="inline-flex items-center gap-1 text-white/90 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Courses
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {openDropdown === 'courses' && (
                <div className="absolute left-0 top-full mt-3 w-80 bg-white dark:bg-[#0F0F0F] text-black dark:text-white border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-xl p-3 z-50">
                  <Link
                    to="/courses"
                    className="block px-3 py-2 rounded-lg text-sm font-semibold text-[#991B1B] dark:text-[#F87171] hover:bg-neutral-100 dark:hover:bg-neutral-900"
                  >
                    Browse All Courses ({courses.length})
                  </Link>
                  <Link
                    to="/python-reference"
                    className="block px-3 py-2 rounded-lg text-sm font-semibold text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900"
                  >
                    Python Reference Center (16 Categories)
                  </Link>
                  <div className="my-2 border-t border-neutral-200 dark:border-neutral-800" />
                  <div className="grid grid-cols-1 gap-0.5">
                    {CATEGORIES.slice(0, 6).map((cat) => (
                      <Link
                        key={cat.slug}
                        to={`/categories/${cat.slug}`}
                        className="px-3 py-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors"
                      >
                        <div className="text-sm font-medium text-black dark:text-white">
                          {cat.name}
                        </div>
                        <div className="text-xs text-neutral-600 dark:text-neutral-400 truncate">
                          {cat.description}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Tracks Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((d) => (d === 'tracks' ? null : 'tracks'))
                }
                className="inline-flex items-center gap-1 text-white/90 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Tracks
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {openDropdown === 'tracks' && (
                <div className="absolute left-0 top-full mt-3 w-72 bg-white dark:bg-[#0F0F0F] text-black dark:text-white border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-xl p-3 z-50 space-y-1">
                  <Link
                    to="/tracks/career"
                    className="block px-3 py-2.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900"
                  >
                    <div className="text-sm font-semibold text-black dark:text-white">
                      Career Tracks
                    </div>
                    <div className="text-xs text-neutral-600 dark:text-neutral-400">
                      Role-based roadmaps for analysts & engineers
                    </div>
                  </Link>
                  <Link
                    to="/tracks/skills"
                    className="block px-3 py-2.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900"
                  >
                    <div className="text-sm font-semibold text-black dark:text-white">
                      Skill Tracks
                    </div>
                    <div className="text-xs text-neutral-600 dark:text-neutral-400">
                      Focused skill bundles in Python, SQL, AI & ML
                    </div>
                  </Link>
                  <Link
                    to="/code-alongs"
                    className="block px-3 py-2.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900"
                  >
                    <div className="text-sm font-semibold text-black dark:text-white">
                      Code-Alongs
                    </div>
                    <div className="text-xs text-neutral-600 dark:text-neutral-400">
                      Guided interactive coding workshops
                    </div>
                  </Link>
                </div>
              )}
            </div>

            <Link
              to="/practice"
              className="text-white/90 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Practice
            </Link>
            <Link
              to="/compiler"
              className="text-white/90 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Compiler
            </Link>
            <Link
              to="/ai-tutor"
              className="text-white/90 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              AI Tutor
            </Link>
            <Link
              to="/docs"
              className="text-white/90 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Docs
            </Link>
            <Link
              to="/support"
              className="text-white/90 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Support
            </Link>
          </nav>

          {/* Zone 3: Search, Theme & Primary Account/CTA */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search platform"
              className="inline-flex items-center gap-2 px-2.5 py-2 text-sm text-white/90 hover:text-white hover:bg-black/25 rounded-lg border border-white/25 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4" />
              <span className="hidden xl:inline text-xs">Search</span>
            </button>

            <ThemeModeSwitch variant="header" />

            {user ? (
              <div className="relative flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setOpenDropdown((d) => (d === 'account' ? null : 'account'))
                  }
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/25 bg-black/25 hover:bg-black/40 text-white text-sm font-medium whitespace-nowrap shrink-0"
                >
                  <span className="w-6 h-6 rounded-full bg-black text-white border border-white/25 text-xs font-semibold flex items-center justify-center shrink-0">
                    {(profile?.displayName || user.email || 'L')[0].toUpperCase()}
                  </span>
                  <span className="hidden md:inline max-w-[100px] truncate">
                    {profile?.displayName || 'Account'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-white/80" />
                </button>

                {openDropdown === 'account' && (
                  <div className="absolute right-0 top-full mt-3 w-60 bg-white dark:bg-[#0F0F0F] text-black dark:text-white border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-xl p-2 z-50">
                    <div className="px-3 py-2 border-b border-neutral-200 dark:border-neutral-800 mb-1">
                      <p className="text-sm font-semibold text-black dark:text-white truncate">
                        {profile?.displayName || 'Learner'}
                      </p>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400 truncate">
                        {user.email}
                      </p>
                    </div>
                    <Link to="/status" className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900">
                      <User className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                      User Status &amp; Profile
                    </Link>
                    <Link to="/dashboard" className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900">
                      <LayoutDashboard className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                      Dashboard
                    </Link>
                    <Link to="/my-learning" className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900">
                      <BookOpen className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                      My Learning
                    </Link>
                    <Link to="/compiler" className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900">
                      <Terminal className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                      Universal Compiler
                    </Link>
                    <Link to="/ai-tutor" className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900">
                      <Bot className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                      AI Tutor
                    </Link>
                    <Link to="/achievements" className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900">
                      <Award className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                      Achievements
                    </Link>
                    <Link to="/settings" className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900">
                      <Settings className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                      Settings
                    </Link>
                    <Link to="/support" className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900">
                      <LifeBuoy className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                      Email Support
                    </Link>
                    {isOwner && (
                      <Link
                        to="/admin/curriculum"
                        className="flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-[#991B1B] dark:text-[#F87171] rounded-lg hover:bg-crimson-50 dark:hover:bg-crimson-950/50"
                      >
                        <Layers className="w-4 h-4" />
                        Curriculum Studio
                      </Link>
                    )}
                    {isAdmin && (
                      <Link
                        to="/admin"
                        className="flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-[#991B1B] dark:text-[#F87171] rounded-lg hover:bg-crimson-50 dark:hover:bg-crimson-950/50"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Admin Panel
                      </Link>
                    )}
                    <div className="my-1 border-t border-neutral-200 dark:border-neutral-800" />
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await signOutUser();
                        } finally {
                          navigate('/');
                        }
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-[#B91C1C] dark:text-[#F87171] rounded-lg hover:bg-crimson-50 dark:hover:bg-crimson-950/40"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="hidden sm:inline-flex px-3 py-2 text-sm font-medium text-white/90 hover:text-white whitespace-nowrap shrink-0"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex px-4 py-2 text-sm font-semibold rounded-lg bg-black text-white hover:bg-[#1A1A1A] transition-colors whitespace-nowrap shrink-0"
                >
                  Start Free
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg text-white hover:bg-black/25"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white dark:bg-[#0F0F0F] text-black dark:text-white border-b border-neutral-200 dark:border-neutral-800 px-4 py-4 space-y-2 shadow-xl">
            {[
              { label: 'Learn Hub (Dashboard)', to: '/dashboard' },
              { label: 'All Courses', to: '/courses' },
              { label: 'Career Tracks', to: '/tracks/career' },
              { label: 'Skill Tracks', to: '/tracks/skills' },
              { label: 'Daily Practice', to: '/practice' },
              { label: 'Code-Alongs', to: '/code-alongs' },
              { label: 'Universal Compiler', to: '/compiler' },
              { label: 'AI Tutor', to: '/ai-tutor' },
              { label: 'Skill Docs & Resources', to: '/docs' },
              { label: 'Contact & Support', to: '/support' },
              ...(isOwner ? [{ label: 'Curriculum Studio', to: '/admin/curriculum' }] : []),
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-3 mt-2 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between px-3">
              <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Display Mode
              </span>
              <ThemeModeSwitch variant="surface" />
            </div>
          </div>
        )}
      </header>

      {/* Main Viewport */}
      <main className="flex-1">{children}</main>

      {/* Clean Jet-Black & Crimson Editorial Footer */}
      <footer
        className={`bg-black text-white border-t-2 border-[#B91C1C] ${
          location.pathname === '/dashboard' ? 'mt-0' : 'mt-20'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
            <div className="col-span-2">
              <Link to="/" className="font-display text-xl font-bold text-white inline-flex items-baseline gap-0.5">
                <span>tech</span>
                <span className="text-xs font-mono font-semibold text-[#F87171]">.com</span>
              </Link>
              <p className="mt-3 text-sm text-neutral-300 max-w-xs leading-relaxed">
                tech.com — Interactive learning platform for Python, C++, Java, SQL, HTML, CSS, AI systems, and data science with live browser execution, universal compiler, daily practice, and adaptive AI tutoring.
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Learn</h3>
              <ul className="space-y-2 text-sm text-neutral-300">
                <li><Link to="/courses" className="hover:text-[#F87171] transition-colors">All Courses</Link></li>
                <li><Link to="/tracks/career" className="hover:text-[#F87171] transition-colors">Career Tracks</Link></li>
                <li><Link to="/tracks/skills" className="hover:text-[#F87171] transition-colors">Skill Tracks</Link></li>
                <li><Link to="/practice" className="hover:text-[#F87171] transition-colors">Daily Practice</Link></li>
                <li><Link to="/code-alongs" className="hover:text-[#F87171] transition-colors">Code-Alongs</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Platform</h3>
              <ul className="space-y-2 text-sm text-neutral-300">
                <li><Link to="/compiler" className="hover:text-[#F87171] transition-colors">Universal Compiler</Link></li>
                <li><Link to="/python-reference" className="hover:text-[#F87171] transition-colors">Python Reference Center</Link></li>
                <li><Link to="/ai-tutor" className="hover:text-[#F87171] transition-colors">AI Tutor</Link></li>
                <li><Link to="/resources" className="hover:text-[#F87171] transition-colors">Resources</Link></li>
                <li><Link to="/support" className="hover:text-[#F87171] transition-colors">Contact &amp; Support</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Account</h3>
              <ul className="space-y-2 text-sm text-neutral-300">
                <li><Link to="/dashboard" className="hover:text-[#F87171] transition-colors">Learn Hub</Link></li>
                <li><Link to="/my-learning" className="hover:text-[#F87171] transition-colors">My Learning</Link></li>
                <li><Link to="/achievements" className="hover:text-[#F87171] transition-colors">Achievements</Link></li>
                <li><Link to="/profile" className="hover:text-[#F87171] transition-colors">Profile</Link></li>
                <li><Link to="/settings" className="hover:text-[#F87171] transition-colors">Settings</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-400">
            <p>© {new Date().getFullYear()} tech (tech.com). All rights reserved.</p>
            <div className="flex items-center gap-6">
              <Link to="/docs" className="hover:text-white">Skill Documentation</Link>
              <Link to="/support" className="hover:text-white">Contact &amp; Support</Link>
              <Link to="/compiler" className="hover:text-white">Universal Compiler</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Global Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <Search className="w-5 h-5 text-slate-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search courses, tracks, skill docs..."
                className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 px-2">
                  Courses
                </p>
                {searchResults.courses.length === 0 ? (
                  <p className="text-sm text-slate-500 px-2">No matching courses.</p>
                ) : (
                  <div className="space-y-1">
                    {searchResults.courses.map((c) => (
                      <Link
                        key={c.slug}
                        to={`/courses/${c.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <div>
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {c.title}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {c.technology} · {c.difficulty} · {c.durationHours}h
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {searchResults.tracks.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 px-2">
                    Learning Tracks
                  </p>
                  <div className="space-y-1">
                    {searchResults.tracks.map((t) => (
                      <Link
                        key={t.slug}
                        to={`/tracks/${t.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {t.title}
                        </div>
                        <span className="text-xs text-slate-500 capitalize">
                          {t.type} Track
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.docs.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 px-2">
                    Skill Docs
                  </p>
                  <div className="space-y-1">
                    {searchResults.docs.map((d) => (
                      <Link
                        key={d.slug}
                        to={`/docs/${d.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {d.title}
                        </div>
                        <span className="text-xs text-slate-500">{d.skill}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.resources.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 px-2">
                    Guides &amp; Articles
                  </p>
                  <div className="space-y-1">
                    {searchResults.resources.map((r) => (
                      <Link
                        key={r.slug}
                        to={`/resources/${r.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {r.title}
                        </div>
                        <span className="text-xs text-slate-500">{r.type}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sitewide Coding & Study Chatbot */}
      <ChatbotWidget />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 right-5 z-50 px-4 py-3 rounded-lg border text-sm font-medium shadow-lg ${
            toast.type === 'error'
              ? 'bg-[#7F1D1D] text-white border-[#DC2626]'
              : toast.type === 'success'
              ? 'bg-[#991B1B] text-white border-[#DC2626]'
              : 'bg-black text-white border-neutral-700'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
